"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import type { IDetectedBarcode } from "@yudiel/react-qr-scanner";
import { getContract, prepareContractCall, sendAndConfirmTransaction } from "thirdweb";
import { useActiveAccount } from "thirdweb/react";
import { BasescanLink } from "@/components/basescan-link";
import { QueueRow } from "@/components/demo-panel";
import { Check, FfNfc, FfPay, FfRefund, FfSplit, FfSync } from "@/components/icons";
import { TopUpSheet } from "@/components/top-up-sheet";
import { useWallet } from "@/components/wallet-provider";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { getVendor } from "@/data";
import { addresses, basescanTxUrl, fairKmAbi, formatKM } from "@/lib/contracts";
import { enqueuePayment, readOffline, readQueue, serverQueue, subscribeDemo } from "@/lib/demo-panel";
import { txErrorMessage } from "@/lib/errors";
import { nfcGranted, nfcSupported, parseNfcBill, scanNfc } from "@/lib/nfc";
import type { NfcBill } from "@/lib/nfc";
import { readPayments, rememberPayment, serverPayments, subscribePayments } from "@/lib/payment-history";
import { submitFestivalPayment } from "@/lib/submit-payment";
import { client, thirdwebChain } from "@/lib/thirdweb";
import { cn } from "@/lib/utils";

const QrScanner = dynamic(() => import("@yudiel/react-qr-scanner").then((mod) => mod.Scanner), { ssr: false });

type Phase = "idle" | "scan" | "nfc" | "amount" | "confirm" | "queued" | "success";
type Entry = "manual" | "nfc";
/** none: no Web NFC (iPhone). ask: needs one tap for permission. on: waiting for a terminal. off: refused or switched off. */
type NfcState = "none" | "ask" | "on" | "off";
type OrderLine = { name: string; qty: number; cents: number };
type Order = { lines: OrderLine[]; total: number };
type Draft = {
  vendorId: number;
  name: string;
  amount: number;
  orderId: string;
  source: "scan" | "manual" | "nfc";
  /** Items picked in the stall sheet. Only set for that path. */
  lines?: OrderLine[];
};

const keys = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  [",", "0", "back"],
] as const;

function keypadToCents(raw: string) {
  if (!raw || raw === ",") return 0;
  const normalized = raw.endsWith(",") ? raw.slice(0, -1) : raw;
  const [whole, frac = ""] = normalized.split(",");
  return Number(whole || "0") * 100 + Number((frac + "00").slice(0, 2));
}

function appendKey(current: string, key: string) {
  if (key === ",") {
    if (current.includes(",")) return current;
    return `${current || "0"},`;
  }
  const [whole, frac] = current.split(",");
  if (frac !== undefined) {
    if (frac.length >= 2) return current;
    return `${whole},${frac}${key}`;
  }
  if (whole.length >= 4) return current;
  if (whole === "0") return key;
  return `${whole}${key}`;
}

/** FestivalPay's default vendor share is 90%. The tablet shows the real Payment split. */
function splitPreview(cents: number) {
  const vendorPart = Math.floor((cents * 90) / 100);
  return { vendorPart, organizerPart: cents - vendorPart };
}

function newOrderId() {
  const bytes = crypto.getRandomValues(new Uint8Array(3));
  const suffix = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `order-${suffix}`;
}

function parsePayQr(raw: string) {
  try {
    const data = JSON.parse(raw) as { t?: string; vendorId?: unknown; amount?: unknown; orderId?: unknown };
    if (data.t !== "pay") return null;
    const vendorId = Number(data.vendorId);
    const amount = Number(data.amount);
    const orderId = typeof data.orderId === "string" ? data.orderId.trim() : "";
    if (!Number.isInteger(vendorId) || vendorId <= 0 || !Number.isInteger(amount) || amount <= 0) return null;
    if (!orderId || orderId.length > 64) return null;
    return { vendorId, amount, orderId };
  } catch {
    return null;
  }
}

function formatWhen(at: number) {
  const date = new Date(at);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function PayPanel({
  vendorId,
  autoScan = false,
  order = null,
  bill = null,
}: {
  vendorId: number | null;
  autoScan?: boolean;
  /** Items picked in the stall sheet: the panel opens straight on the confirm step. */
  order?: Order | null;
  /** Bill read over NFC by the phone itself: the panel opens straight on the confirm step. */
  bill?: NfcBill | null;
}) {
  const wallet = useWallet();
  const router = useRouter();
  const account = useActiveAccount();
  const stall = vendorId ? getVendor(vendorId) : undefined;
  const picked = order && stall ? order : null;
  const [phase, setPhase] = useState<Phase>(picked || (bill && stall) ? "confirm" : autoScan || stall ? "scan" : "idle");
  const [entry, setEntry] = useState<Entry>("manual");
  const [draft, setDraft] = useState<Draft | null>(() =>
    picked && stall
      ? { vendorId: stall.id, name: stall.name, amount: picked.total, orderId: newOrderId(), source: "manual", lines: picked.lines }
      : bill && stall
        ? { ...bill, name: stall.name, source: "nfc" }
        : null,
  );
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [payStage, setPayStage] = useState<"send" | "wait">("send");
  const [keypad, setKeypad] = useState("");
  const [hash, setHash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [refunding, setRefunding] = useState(false);
  const [refundError, setRefundError] = useState<string | null>(null);
  const [refunded, setRefunded] = useState<{ amount: number; hash: string | null } | null>(null);
  const payments = useSyncExternalStore(subscribePayments, readPayments, serverPayments);
  const queue = useSyncExternalStore(subscribeDemo, readQueue, serverQueue);
  const busy = useRef(false);
  const seenScan = useRef(false);
  const seenNfc = useRef(false);
  const tapping = useRef(false);
  const nfcScan = useRef<AbortController | null>(null);
  const [nfcState, setNfcState] = useState<NfcState>("none");
  const [nfcHint, setNfcHint] = useState<string | null>(null);

  // Opened from the Plati button (?pay=scan): once the visitor closes, cancels or finishes,
  // drop the parameter so the next tap on Plati opens the scanner again.
  useEffect(() => {
    if ((autoScan || bill) && phase === "idle") router.replace("/wallet", { scroll: false });
  }, [autoScan, bill, phase, router]);

  useEffect(() => () => nfcScan.current?.abort(), []);

  // The pay screen reads QR and NFC at the same time. Chrome allows NFC without a tap only after the visitor
  // has agreed once, so the first time the screen shows a button instead.
  useEffect(() => {
    if (phase !== "scan" || !nfcSupported()) return;
    let stopped = false;
    void nfcGranted().then((granted) => {
      if (stopped || nfcScan.current) return;
      if (granted) listenNfc();
      else setNfcState("ask");
    });
    return () => {
      stopped = true;
    };
    // listenNfc only uses refs and state setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  function start() {
    setError(null);
    setScanError(null);
    setNfcHint(null);
    setEntry("manual");
    seenScan.current = false;
    seenNfc.current = false;
    setPhase("scan");
  }

  /**
   * No Web NFC (iPhone, desktop): the tap picks up the charge the stall tablet is showing. The stall and the
   * amount come over by themselves, so nothing is typed. It behaves the same on every route, with or without
   * a stall in the URL.
   */
  async function simulateNfc() {
    if (tapping.current) return;
    tapping.current = true;
    setScanError(null);
    setNfcHint(null);
    setError(null);
    setPhase("nfc");
    const started = Date.now();
    let bill: NfcBill | null = null;
    let offline = false;
    try {
      const response = await fetch("/api/charge", { cache: "no-store" });
      const data = (await response.json().catch(() => null)) as { charge?: { vendorId?: unknown; amount?: unknown; orderId?: unknown } | null } | null;
      const charge = data?.charge;
      if (response.ok && charge) bill = parseNfcBill(`${charge.vendorId}-${charge.amount}-${charge.orderId}`);
    } catch {
      offline = true;
    }
    // Let the tap animation play before the answer shows.
    const remaining = 1400 - (Date.now() - started);
    if (remaining > 0) await new Promise((resolve) => window.setTimeout(resolve, remaining));
    tapping.current = false;
    const vendor = bill ? getVendor(bill.vendorId) : undefined;
    if (!bill || !vendor) {
      setPhase("scan");
      // Its own line under the button, so a camera message from the QR scanner cannot replace it.
      setNfcHint(offline ? "Nema veze. Pokušaj ponovno." : "Nema otvorenog računa. Neka izlagač upiše iznos pa prisloni ponovno.");
      return;
    }
    seenNfc.current = true;
    navigator.vibrate?.(80);
    setDraft({ ...bill, name: vendor.name, source: "nfc" });
    setPhase("confirm");
  }

  /** Without a granted permission this must be called straight from a tap. */
  function listenNfc() {
    stopNfc();
    setNfcHint(null);
    seenNfc.current = false;
    const scan = new AbortController();
    nfcScan.current = scan;
    scanNfc(
      scan.signal,
      (read) => {
        // A QR code or an earlier touch may already have opened a bill.
        if (seenNfc.current || seenScan.current) return;
        const vendor = getVendor(read.vendorId);
        if (!vendor) {
          setNfcHint("Nepoznat štand.");
          return;
        }
        // Keep the reader on until the payment is closed. If it stopped while the phones still touch,
        // Android would read the stall phone itself and open the same bill in a new tab.
        seenNfc.current = true;
        navigator.vibrate?.(80);
        setScanError(null);
        setError(null);
        setDraft({ ...read, name: vendor.name, source: "nfc" });
        setPhase("confirm");
      },
      () => {
        if (!seenNfc.current && !seenScan.current) setNfcHint("Nije očitano. Odmakni mobitel pa ga prisloni ponovno.");
      },
    ).then(
      () => {
        if (!scan.signal.aborted) setNfcState("on");
      },
      (caught) => {
        if (scan.signal.aborted) return;
        console.error("nfc scan failed", caught);
        nfcScan.current = null;
        setNfcState("off");
      },
    );
  }

  function stopNfc() {
    nfcScan.current?.abort();
    nfcScan.current = null;
  }

  function closeSheet() {
    if (paying) return;
    stopNfc();
    setPhase("idle");
    setEntry("manual");
    setError(null);
    setKeypad("");
  }

  function onScan(codes: IDetectedBarcode[]) {
    if (seenScan.current || seenNfc.current) return;
    const raw = codes[0]?.rawValue;
    if (!raw) return;
    const parsed = parsePayQr(raw);
    if (!parsed) {
      setScanError("Ovaj QR nije za plaćanje.");
      return;
    }
    const vendor = getVendor(parsed.vendorId);
    if (!vendor) {
      setScanError("Nepoznat štand.");
      return;
    }
    seenScan.current = true;
    setScanError(null);
    setError(null);
    setDraft({ ...parsed, name: vendor.name, source: "scan" });
    setPhase("confirm");
  }

  function continueManual() {
    const cents = keypadToCents(keypad);
    if (!stall || cents <= 0) return;
    setDraft({
      vendorId: stall.id,
      name: stall.name,
      amount: cents,
      orderId: newOrderId(),
      source: entry === "nfc" ? "nfc" : "manual",
    });
    setError(null);
    setPhase("confirm");
  }

  async function confirmPay() {
    if (!draft || busy.current) return;
    if (wallet.status === "logged-out") {
      wallet.openLogin();
      return;
    }
    if (payments.some((item) => item.orderId === draft.orderId)) {
      setError("Ova narudžba je već plaćena.");
      return;
    }
    if (readOffline()) {
      if (!readQueue().some((item) => item.id === draft.orderId)) {
        enqueuePayment({
          id: draft.orderId,
          vendorId: draft.vendorId,
          vendorName: draft.name,
          cents: draft.amount,
          createdAt: Date.now(),
        });
      }
      setPhase("queued");
      return;
    }
    if (wallet.status === "demo" && wallet.cents < draft.amount) {
      setError("Nema dovoljno sredstava.");
      return;
    }

    busy.current = true;
    setPaying(true);
    setPayStage("send");
    setError(null);
    const stageTimer = window.setTimeout(() => setPayStage("wait"), 2000);
    try {
      const paidHash = await submitFestivalPayment({
        draft,
        status: wallet.status,
        account,
        payerAddress: wallet.address,
        deductDemo: wallet.deductDemo,
        refreshBalance: wallet.refreshBalance,
      });

      rememberPayment({
        orderId: draft.orderId,
        vendorId: draft.vendorId,
        vendorName: draft.name,
        amount: draft.amount,
        hash: paidHash,
        at: Date.now(),
        source: draft.source,
      });
      setHash(paidHash);
      navigator.vibrate?.(60);
      setPhase("success");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : txErrorMessage(caught));
    } finally {
      window.clearTimeout(stageTimer);
      busy.current = false;
      setPaying(false);
    }
  }

  async function refundRest() {
    if (refunding || wallet.cents <= 0) return;
    if (wallet.status === "logged-out") {
      wallet.openLogin();
      return;
    }
    const amount = wallet.cents;
    setRefunding(true);
    setRefundError(null);
    try {
      let paidHash: string | null = null;
      if (wallet.status === "demo") {
        wallet.deductDemo(amount);
      } else if (account && client && addresses.fairKm) {
        const contract = getContract({
          client,
          chain: thirdwebChain,
          address: addresses.fairKm,
          abi: fairKmAbi,
        });
        const transaction = prepareContractCall({
          contract,
          method: "function burn(uint256 value)",
          params: [BigInt(amount)],
        });
        const receipt = await sendAndConfirmTransaction({ account, transaction });
        paidHash = receipt.transactionHash;
        void wallet.refreshBalance();
      } else {
        throw new Error(txErrorMessage());
      }
      setRefunded({ amount, hash: paidHash });
    } catch (caught) {
      setRefundError(caught instanceof Error ? caught.message : txErrorMessage(caught));
    } finally {
      setRefunding(false);
    }
  }

  function finish() {
    stopNfc();
    setPhase("idle");
    setEntry("manual");
    setDraft(null);
    setHash(null);
    setKeypad("");
    setError(null);
  }

  const sheetOpen = phase === "amount" || phase === "confirm";
  const split = draft ? splitPreview(draft.amount) : null;
  // How much the visitor still needs before this payment can go through. Not shown when logged out.
  const missing = draft && wallet.status !== "logged-out" ? Math.max(0, draft.amount - wallet.cents) : 0;

  return (
    <>
      <button
        type="button"
        onClick={start}
        disabled={!wallet.booted}
        className="flex h-14 w-full touch-manipulation items-center justify-center gap-2 rounded-2xl bg-foreground text-lg font-medium text-background focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-60"
      >
        <FfPay size={22} aria-hidden />
        Plati
      </button>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-medium">Povijest</h2>
        {payments.length === 0 && queue.length === 0 ? (
          <p className="text-base text-muted-foreground">Još nema plaćanja.</p>
        ) : (
          <ul className="flex flex-col">
            {queue.map((item) => (
              <QueueRow key={item.id} item={item} />
            ))}
            {payments.map((item) => (
              <li key={item.orderId} className="flex items-center justify-between gap-3 border-b border-border py-3">
                <div className="min-w-0">
                  <p className="flex min-w-0 items-center gap-2 font-medium">
                    <span className="truncate">{item.vendorName}</span>
                    {item.source === "nfc" ? (
                      <span className="shrink-0 rounded-md bg-primary px-1.5 py-0.5 text-xs font-medium leading-none text-primary-foreground">
                        NFC
                      </span>
                    ) : null}
                  </p>
                  <p className="text-sm text-muted-foreground">{formatWhen(item.at)}</p>
                </div>
                <div className="text-right">
                  <p className="font-medium tabular-nums">{formatKM(item.amount)}</p>
                  {item.hash ? (
                    <BasescanLink href={basescanTxUrl(item.hash)} className="text-sm text-primary">
                      Basescan
                    </BasescanLink>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <button
        type="button"
        onClick={() => void refundRest()}
        disabled={!wallet.booted || refunding || wallet.cents <= 0}
        className="flex h-14 w-full touch-manipulation items-center justify-center gap-2 rounded-2xl border border-border bg-card text-lg font-medium focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-40"
      >
        <FfRefund size={22} aria-hidden />
        {refunding ? "Vraćam…" : "Vrati ostatak"}
      </button>
      {refundError ? (
        <p className="text-base font-medium text-destructive" role="alert">
          {refundError}
        </p>
      ) : null}

      <TopUpSheet open={topUpOpen} onOpenChange={setTopUpOpen} />

      {phase === "scan" ? (
        <div className="fixed inset-y-0 left-1/2 z-50 flex w-full max-w-md -translate-x-1/2 flex-col bg-background">
          <div className="flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3">
            <h2 className="flex items-center gap-2 text-xl font-medium">
              <FfPay size={22} aria-hidden />
              Plati
            </h2>
            <button
              type="button"
              onClick={closeSheet}
              className="min-h-12 touch-manipulation rounded-xl px-3 text-base font-medium focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
            >
              Zatvori
            </button>
          </div>
          <div className="relative min-h-0 flex-1 overflow-hidden bg-foreground">
            <QrScanner
              onScan={onScan}
              onError={() => setScanError("Kamera nije dostupna.")}
              constraints={{ facingMode: "environment" }}
              formats={["qr_code"]}
              sound={false}
              components={{ finder: true, torch: false, zoom: false, onOff: false }}
              classNames={{ container: "h-full w-full", video: "h-full w-full object-cover" }}
            />
          </div>
          <div className="flex flex-col gap-3 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <p className={cn("text-center text-base", scanError ? "font-medium text-destructive" : "text-muted-foreground")}>
              {scanError ?? "Usmjeri kameru na QR kod s terminala."}
            </p>
            {nfcState === "none" ? null : <NfcRow state={nfcState} hint={nfcHint} onEnable={listenNfc} />}
            {nfcState === "none" || nfcState === "off" ? (
              <button
                type="button"
                onClick={() => void simulateNfc()}
                className="flex h-14 touch-manipulation items-center justify-center gap-2 rounded-2xl bg-primary text-lg font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
              >
                <FfNfc size={22} aria-hidden />
                Prisloni mobitel
              </button>
            ) : null}
            {(nfcState === "none" || nfcState === "off") && nfcHint ? (
              <p role="status" className="text-center text-base font-medium text-destructive">
                {nfcHint}
              </p>
            ) : null}
            {stall ? (
              <button
                type="button"
                onClick={() => {
                  setScanError(null);
                  setEntry("manual");
                  setPhase("amount");
                }}
                className="flex h-12 touch-manipulation items-center justify-center rounded-2xl text-base font-medium text-muted-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
              >
                Unesi iznos
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {phase === "nfc" ? <NfcTapScreen /> : null}

      <Sheet
        open={sheetOpen}
        onOpenChange={(open) => {
          if (!open) closeSheet();
        }}
      >
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="max-h-[min(92dvh,40rem)] overflow-y-auto rounded-t-3xl pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          style={{ left: "50%", right: "auto", width: "min(100%, 28rem)", translate: "-50% 0" }}
        >
          <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-border" />
          {phase === "amount" && stall ? (
            <>
              <SheetHeader className="px-5 pt-4">
                <SheetTitle className="text-2xl font-medium tracking-tight">Unesi iznos</SheetTitle>
                <SheetDescription className="text-base">
                  {entry === "nfc" ? "Upiši iznos s terminala · NFC" : stall.name}
                </SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-4 px-5">
                <p className="text-center text-4xl font-medium tabular-nums">{formatKM(keypadToCents(keypad))}</p>
                <div className="grid grid-cols-3 gap-2">
                  {keys.flat().map((key) => (
                    <button
                      key={key}
                      type="button"
                      aria-label={key === "back" ? "Obriši znamenku" : key === "," ? "Zarez" : key}
                      onClick={() => setKeypad((current) => (key === "back" ? current.slice(0, -1) : appendKey(current, key)))}
                      className="flex min-h-14 touch-manipulation items-center justify-center rounded-2xl bg-muted text-2xl font-medium focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
                    >
                      {key === "back" ? "⌫" : key}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={continueManual}
                  disabled={keypadToCents(keypad) <= 0}
                  className="flex h-14 touch-manipulation items-center justify-center rounded-2xl bg-primary text-lg font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-40"
                >
                  Nastavi
                </button>
              </div>
            </>
          ) : null}

          {phase === "confirm" && draft ? (
            <>
              <SheetHeader className="px-5 pt-4">
                <SheetTitle className="text-[22px] leading-tight font-medium tracking-tight text-balance">{draft.name}</SheetTitle>
                <SheetDescription className="sr-only">Potvrdi plaćanje.</SheetDescription>
                <p className="text-[44px] leading-none font-medium tracking-tight tabular-nums">{formatKM(draft.amount)}</p>
              </SheetHeader>
              <div className="flex flex-col gap-4 px-5">
                <ul className="flex flex-col rounded-2xl bg-card px-4 ring-1 ring-foreground/10">
                  {draft.lines?.map((line) => (
                    <li key={line.name} className="flex items-baseline justify-between gap-3 border-b border-border py-3 text-base">
                      <span className="min-w-0">
                        {line.qty} × {line.name}
                      </span>
                      <span className="shrink-0 tabular-nums">{formatKM(line.cents)}</span>
                    </li>
                  ))}
                  <li className="flex items-baseline justify-between gap-3 py-3 text-base">
                    <span>Naknada</span>
                    <span className="tabular-nums">{formatKM(0)}</span>
                  </li>
                </ul>
                {split ? (
                  <div>
                    <div className="flex h-2 gap-1" role="img" aria-label={`Štand ${formatKM(split.vendorPart)}, organizator ${formatKM(split.organizerPart)}`}>
                      <span className="rounded-full bg-primary" style={{ flexGrow: split.vendorPart }} />
                      {split.organizerPart > 0 ? <span className="rounded-full bg-navy" style={{ flexGrow: split.organizerPart }} /> : null}
                    </div>
                    <p className="mt-2 flex justify-between gap-3 text-sm">
                      <span>Štand {formatKM(split.vendorPart)}</span>
                      <span>Organizator {formatKM(split.organizerPart)}</span>
                    </p>
                  </div>
                ) : null}
                {wallet.status !== "logged-out" ? (
                  <p className={cn("text-base", missing > 0 ? "font-medium text-destructive" : "text-muted-foreground")}>
                    {missing > 0
                      ? `Nedostaje ti ${formatKM(missing)}.`
                      : `Nakon plaćanja ostaje ti ${formatKM(wallet.cents - draft.amount)}.`}
                  </p>
                ) : null}
                {error ? <p className="text-base font-medium text-destructive">{error}</p> : null}
                {paying ? (
                  <div role="status" className="flex h-14 items-center justify-center gap-3 text-lg font-medium">
                    <span className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary" aria-hidden />
                    {payStage === "send" ? "Šaljem plaćanje…" : "Čekam potvrdu…"}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => (missing > 0 ? setTopUpOpen(true) : void confirmPay())}
                    className="flex h-14 touch-manipulation items-center justify-center gap-2 rounded-2xl bg-primary text-lg font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
                  >
                    <FfPay size={22} aria-hidden />
                    {wallet.status === "logged-out" ? "Prijavi se" : missing > 0 ? "Nadoplati" : `Plati ${formatKM(draft.amount)}`}
                  </button>
                )}
                {paying ? null : (
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      if (draft.lines && stall) {
                        // A picked order goes back to the map with the same stall open.
                        router.push(`/f/${stall.festivalSlug}/map?stall=${stall.id}`);
                      } else if (bill) {
                        closeSheet();
                      } else if (draft.source === "manual" && stall) {
                        // Only a typed amount has a keypad to return to.
                        setEntry("manual");
                        setPhase("amount");
                      } else {
                        // A QR or NFC bill goes back to the pay screen.
                        start();
                      }
                    }}
                    className="flex h-12 touch-manipulation items-center justify-center rounded-2xl text-base font-medium text-muted-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
                  >
                    Odustani
                  </button>
                )}
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      {phase === "queued" && draft ? (
        <div className="fixed inset-y-0 left-1/2 z-50 flex w-full max-w-md -translate-x-1/2 flex-col items-center justify-center gap-5 bg-background px-6 text-center text-foreground">
          <FfSync size={64} className="text-navy" aria-hidden />
          <div>
            <p className="text-4xl font-medium tracking-tight">Na čekanju</p>
            <p className="mt-3 text-4xl font-medium tabular-nums">{formatKM(draft.amount)}</p>
            <p className="mt-2 text-xl font-medium">{draft.name}</p>
            <p className="mt-4 text-base text-muted-foreground">Poslat će se čim se vrati mreža</p>
          </div>
          <button
            type="button"
            onClick={finish}
            className="flex h-14 w-full touch-manipulation items-center justify-center rounded-2xl bg-[#1F3A5F] text-lg font-medium text-[#ffffff] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#1F3A5F]"
          >
            U redu
          </button>
        </div>
      ) : null}

      {phase === "success" && draft ? (
        <div className="fixed inset-y-0 left-1/2 z-50 flex w-full max-w-md -translate-x-1/2 flex-col items-center justify-center gap-5 bg-success-screen px-6 text-center text-success-ink">
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 22 }}
            className="flex size-24 items-center justify-center rounded-full bg-success-ink text-success-screen"
          >
            <Check className="size-12" strokeWidth={3} aria-hidden />
          </motion.div>
          <div>
            <p className="text-4xl font-medium tracking-tight">Plaćeno ✓</p>
            <p className="mt-3 text-4xl font-medium tabular-nums">{formatKM(draft.amount)}</p>
            <p className="mt-2 text-xl font-medium">{draft.name}</p>
            <p className="mt-4 flex flex-wrap items-center justify-center gap-2 text-balance text-lg">
              <FfSplit size={22} className="shrink-0" aria-hidden />
              <span>
                Štand {formatKM(split?.vendorPart ?? 0)} · Organizator {formatKM(split?.organizerPart ?? 0)}
              </span>
            </p>
          </div>
          {hash ? <BasescanLink href={basescanTxUrl(hash)} className="text-lg">Pogledaj na Basescanu</BasescanLink> : null}
          <button
            type="button"
            onClick={finish}
            className="flex h-14 w-full touch-manipulation items-center justify-center rounded-2xl bg-success-ink text-lg font-medium text-success-screen focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-success-ink"
          >
            Gotovo
          </button>
        </div>
      ) : null}
      {refunded ? (
        <div className="fixed inset-y-0 left-1/2 z-50 flex w-full max-w-md -translate-x-1/2 flex-col items-center justify-center gap-5 bg-success-screen px-6 text-center text-success-ink">
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 22 }}
            className="flex size-24 items-center justify-center rounded-full bg-success-ink text-success-screen"
          >
            <FfRefund size={48} aria-hidden />
          </motion.div>
          <p className="text-balance text-3xl font-medium tracking-tight">
            {formatKM(refunded.amount)} vraćeno na tvoju karticu
          </p>
          {refunded.hash ? (
            <BasescanLink href={basescanTxUrl(refunded.hash)} className="text-lg">
              Pogledaj na Basescanu
            </BasescanLink>
          ) : null}
          <button
            type="button"
            onClick={() => setRefunded(null)}
            className="flex h-14 w-full touch-manipulation items-center justify-center rounded-2xl bg-success-ink text-lg font-medium text-success-screen focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-success-ink"
          >
            Gotovo
          </button>
        </div>
      ) : null}
    </>
  );
}

function PhoneOutline() {
  return (
    <svg
      viewBox="0 0 64 112"
      className="h-36 w-auto text-foreground"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden
    >
      <path d="M8 4 H56 V108 H8 Z" />
      <path d="M24 14 H40" />
      <path d="M26 98 H38" />
    </svg>
  );
}

function TerminalOutline() {
  return (
    <svg
      viewBox="0 0 80 112"
      className="h-36 w-auto text-foreground"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden
    >
      <path d="M14 8 H66 V74 H14 Z" />
      <path d="M24 18 H56 V42 H24 Z" />
      <path d="M28 52 H52" />
      <path d="M28 60 H44" />
      <path d="M18 74 H62 V104 H18 Z" />
    </svg>
  );
}

/** The NFC half of the pay screen. It listens next to the camera, so the visitor does not have to choose. */
function NfcRow({ state, hint, onEnable }: { state: Exclude<NfcState, "none">; hint: string | null; onEnable: () => void }) {
  if (state !== "on") {
    return (
      <>
        <button
          type="button"
          onClick={onEnable}
          className="flex h-14 touch-manipulation items-center justify-center gap-2 rounded-2xl bg-primary text-lg font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          <FfNfc size={22} aria-hidden />
          {state === "ask" ? "Uključi plaćanje prislanjanjem" : "Pokušaj ponovno"}
        </button>
        {state === "off" ? (
          <p className="text-center text-base font-medium text-destructive" role="alert">
            Uključi NFC u postavkama mobitela ili skeniraj QR.
          </p>
        ) : null}
      </>
    );
  }
  return (
    <div role="status" className="flex items-center gap-4 rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
      <span className="relative flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full bg-primary"
          animate={{ scale: [1, 1.5], opacity: [0.35, 0] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
        />
        <FfNfc size={26} className="relative" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-lg leading-tight font-medium">Ili prisloni mobitel uz terminal</span>
        <span className={cn("mt-0.5 block text-base", hint ? "font-medium text-destructive" : "text-muted-foreground")}>
          {hint ?? "Račun se otvara sam."}
        </span>
      </span>
    </div>
  );
}

function NfcTapScreen() {
  // Radii sit just above half the chord so the arcs stay valid. An exact semicircle collapses in some browsers.
  const arcs = [
    { d: "M14 33 A16 16 0 0 0 14 63", delay: 0 },
    { d: "M17 24 A26 26 0 0 0 17 72", delay: 0.16 },
    { d: "M20 14 A36 36 0 0 0 20 82", delay: 0.32 },
  ];
  return (
    <div
      role="status"
      className="fixed inset-y-0 left-1/2 z-50 flex w-full max-w-md -translate-x-1/2 flex-col items-center justify-center gap-10 bg-background px-6 text-center text-foreground"
    >
      <div className="flex w-full items-center justify-center">
        <motion.div
          className="shrink-0"
          initial={{ x: -28 }}
          animate={{ x: 16 }}
          transition={{ duration: 1.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <PhoneOutline />
        </motion.div>
        <svg
          viewBox="0 0 52 96"
          className="-mx-1 h-40 w-20 shrink-0 text-primary"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="square"
          aria-hidden
        >
          {arcs.map((arc) => (
            <motion.path
              key={arc.d}
              d={arc.d}
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1.15, repeat: Infinity, ease: "easeInOut", delay: arc.delay }}
            />
          ))}
        </svg>
        <div className="shrink-0">
          <TerminalOutline />
        </div>
      </div>
      <p className="max-w-[18rem] text-balance text-2xl font-medium tracking-tight">
        Prisloni mobitel uz terminal kućice
      </p>
    </div>
  );
}
