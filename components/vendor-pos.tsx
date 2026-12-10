"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { createPublicClient, http, keccak256, parseAbiItem, toBytes } from "viem";
import { BasescanLink } from "@/components/basescan-link";
import { Check, FfNfc, FfSplit, Minus } from "@/components/icons";
import { addresses, basescanTxUrl, chain, formatKM, toCents } from "@/lib/contracts";
import { cn } from "@/lib/utils";

const publicClient = createPublicClient({
  chain,
  transport: http(),
});

const paymentEvent = parseAbiItem(
  "event Payment(address indexed payer, uint256 indexed vendorId, uint256 amount, uint256 vendorPart, uint256 organizerPart, bytes32 indexed orderId)",
);

type MenuItem = { name: string; priceKM: number };
type Line = { name: string; priceCents: number; qty: number };
type Source = "menu" | "keypad";
type Charge = { orderId: string; amount: number };
type Paid = { vendorPart: number; organizerPart: number; hash: string | null };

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

function newOrderId() {
  const bytes = crypto.getRandomValues(new Uint8Array(3));
  const suffix = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `order-${suffix}`;
}

function payQr(vendorId: number, amount: number, orderId: string) {
  return JSON.stringify({ t: "pay", vendorId, amount, orderId });
}

/** Hidden stage fallback when the chain is slow. The contract split replaces this if a Payment arrives. */
function splitLocal(cents: number): Paid {
  const vendorPart = Math.floor((cents * 90) / 100);
  return { vendorPart, organizerPart: cents - vendorPart, hash: null };
}

export function VendorPos({
  vendorId,
  name,
  menu,
}: {
  vendorId: number;
  name: string;
  menu: MenuItem[];
}) {
  const [lines, setLines] = useState<Line[]>([]);
  const [keypad, setKeypad] = useState("");
  const [source, setSource] = useState<Source>("menu");
  const [charge, setCharge] = useState<Charge | null>(null);
  const [paid, setPaid] = useState<Paid | null>(null);
  const pressTimer = useRef<number | null>(null);
  const sourceRef = useRef<Source>("menu");
  const fromBlockRef = useRef<{ orderId: string; block: bigint; chargedAt: bigint } | null>(null);

  const menuCents = lines.reduce((sum, line) => sum + line.priceCents * line.qty, 0);
  const draftCents = source === "keypad" ? keypadToCents(keypad) : menuCents;
  const activeCents = charge?.amount ?? draftCents;
  const locked = charge !== null;

  useEffect(() => {
    return () => {
      if (pressTimer.current !== null) window.clearTimeout(pressTimer.current);
    };
  }, []);

  useEffect(() => {
    const festivalPay = addresses.festivalPay;
    if (!charge || paid?.hash || !festivalPay) return;
    const payAddress = festivalPay;
    const orderId = charge.orderId;
    const amount = charge.amount;
    const orderHash = keccak256(toBytes(orderId));
    let stopped = false;
    let logged = false;

    async function poll() {
      try {
        const latest = await publicClient.getBlockNumber();
        if (!fromBlockRef.current || fromBlockRef.current.orderId !== orderId) {
          fromBlockRef.current = {
            orderId,
            block: latest > BigInt(30) ? latest - BigInt(30) : BigInt(0),
            chargedAt: latest,
          };
        }
        const { block: fromBlock, chargedAt } = fromBlockRef.current;
        const start = latest - fromBlock > BigInt(2000) ? latest - BigInt(2000) : fromBlock;
        const orderLogs = await publicClient.getLogs({
          address: payAddress,
          event: paymentEvent,
          args: { orderId: orderHash },
          fromBlock: start,
          toBlock: latest,
        });
        let vendorLogs: typeof orderLogs = [];
        try {
          vendorLogs = await publicClient.getLogs({
            address: payAddress,
            event: paymentEvent,
            args: { vendorId: BigInt(vendorId) },
            fromBlock: start,
            toBlock: latest,
          });
        } catch (error) {
          if (!logged) {
            console.error("payment poll failed", error);
            logged = true;
          }
        }
        if (stopped) return;
        const orderLog = orderLogs.at(-1);
        if (orderLog) {
          if (!orderLog.transactionHash) return;
          const { vendorPart, organizerPart } = orderLog.args;
          if (vendorPart === undefined || organizerPart === undefined) return;
          setPaid({
            vendorPart: Number(vendorPart),
            organizerPart: Number(organizerPart),
            hash: orderLog.transactionHash,
          });
          return;
        }
        // Simulated NFC pays this stall the same amount under a new orderId.
        const amountLog = vendorLogs.find((payment) => {
          if (!payment.transactionHash || payment.blockNumber == null || payment.blockNumber <= chargedAt) return false;
          return payment.args.amount === BigInt(amount);
        });
        if (!amountLog?.transactionHash) return;
        const { vendorPart, organizerPart } = amountLog.args;
        if (vendorPart === undefined || organizerPart === undefined) return;
        setPaid({
          vendorPart: Number(vendorPart),
          organizerPart: Number(organizerPart),
          hash: amountLog.transactionHash,
        });
      } catch (error) {
        if (!logged) {
          console.error("payment poll failed", error);
          logged = true;
        }
      }
    }

    void poll();
    const timer = window.setInterval(() => void poll(), 2000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [charge, paid?.hash, vendorId]);

  // Announce the open charge so a phone without NFC hardware can "tap" it. Repeated every few seconds,
  // because the server forgets a charge that goes quiet. Closed again when it is paid, cancelled or the page leaves.
  useEffect(() => {
    if (!charge || paid) return;
    const orderId = charge.orderId;
    const body = JSON.stringify({ vendorId, amount: charge.amount, orderId });
    const announce = () => {
      fetch("/api/charge", { method: "POST", headers: { "Content-Type": "application/json" }, body }).catch(() => {
        // Offline tablet: the QR code still works.
      });
    };
    announce();
    const timer = window.setInterval(announce, 3000);
    return () => {
      window.clearInterval(timer);
      fetch(`/api/charge?orderId=${encodeURIComponent(orderId)}`, { method: "DELETE" }).catch(() => {});
    };
  }, [charge, paid, vendorId]);

  function addItem(item: MenuItem) {
    if (locked) return;
    const priceCents = toCents(item.priceKM);
    const switching = sourceRef.current !== "menu";
    sourceRef.current = "menu";
    setSource("menu");
    setKeypad("");
    setLines((current) => {
      const base = switching ? [] : current;
      const existing = base.find((line) => line.name === item.name);
      if (!existing) return [...base, { name: item.name, priceCents, qty: 1 }];
      return base.map((line) => (line.name === item.name ? { ...line, qty: line.qty + 1 } : line));
    });
  }

  function decrement(itemName: string) {
    if (locked) return;
    setLines((current) =>
      current.flatMap((line) => {
        if (line.name !== itemName) return [line];
        if (line.qty <= 1) return [];
        return [{ ...line, qty: line.qty - 1 }];
      }),
    );
  }

  function typeKey(key: string) {
    if (locked) return;
    if (key === "back") {
      if (sourceRef.current !== "keypad") return;
      setKeypad((current) => current.slice(0, -1));
      return;
    }
    const switching = sourceRef.current !== "keypad";
    sourceRef.current = "keypad";
    setSource("keypad");
    if (switching) setLines([]);
    setKeypad((current) => appendKey(switching ? "" : current, key));
  }

  function clearOrder() {
    if (locked) return;
    sourceRef.current = "menu";
    setLines([]);
    setKeypad("");
    setSource("menu");
  }

  function naplati() {
    if (draftCents <= 0 || charge) return;
    setCharge({ orderId: newOrderId(), amount: draftCents });
  }

  function startPress(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || activeCents <= 0 || paid) return;
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture needs a trusted event. The timer still runs.
    }
    if (pressTimer.current !== null) window.clearTimeout(pressTimer.current);
    const cents = activeCents;
    pressTimer.current = window.setTimeout(() => {
      pressTimer.current = null;
      setPaid((current) => (current?.hash ? current : splitLocal(cents)));
    }, 2000);
  }

  function endPress() {
    if (pressTimer.current === null) return;
    window.clearTimeout(pressTimer.current);
    pressTimer.current = null;
  }

  function newOrder() {
    endPress();
    sourceRef.current = "menu";
    setPaid(null);
    setCharge(null);
    setLines([]);
    setKeypad("");
    setSource("menu");
  }

  const qrValue = charge ? payQr(vendorId, charge.amount, charge.orderId) : null;

  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-border px-5 py-4 md:px-8">
        <img src="/brand/symbol-orange.svg" alt="FairFest" className="h-[28px] w-auto shrink-0" />
        <div>
          <p className="text-sm font-medium text-muted-foreground">Štand</p>
          <h1 className="text-3xl font-medium tracking-tight md:text-4xl">{name}</h1>
        </div>
      </header>

      <div className="grid flex-1 md:grid-cols-[minmax(0,1.2fr)_minmax(22rem,28rem)]">
        <section
          aria-label="Jelovnik"
          inert={locked}
          className={cn("px-5 py-4 md:px-8 md:py-6", locked && "opacity-40")}
        >
          <h2 className="text-sm font-medium text-muted-foreground">Jelovnik</h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {menu.map((item) => {
              const qty = source === "menu" ? (lines.find((line) => line.name === item.name)?.qty ?? 0) : 0;
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => addItem(item)}
                  className={cn(
                    "relative flex min-h-24 touch-manipulation flex-col items-start justify-between rounded-2xl border bg-card px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring",
                    qty > 0 ? "border-primary ring-2 ring-primary" : "border-border",
                  )}
                >
                  <span className="text-lg font-medium leading-tight">{item.name}</span>
                  <span className="text-base font-medium text-primary tabular-nums">{formatKM(toCents(item.priceKM))}</span>
                  {qty > 0 ? (
                    <span className="absolute top-3 right-3 flex size-8 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
                      {qty}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </section>

        <section className="flex flex-col gap-4 border-t border-border bg-card px-5 py-4 md:border-t-0 md:border-l md:px-6 md:py-6">
          {qrValue && charge ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
              <Total amount={activeCents} onPointerDown={startPress} onPointerUp={endPress} onPointerCancel={endPress} />
              {/* FairFest Terminal (Android) reads data-qr and sends it over NFC. A paid bill must not be offered again. */}
              <div className="rounded-3xl bg-white p-4" data-qr={paid ? undefined : qrValue}>
                <QRCodeSVG
                  value={qrValue}
                  size={280}
                  level="M"
                  marginSize={2}
                  bgColor="#ffffff"
                  fgColor="#0a0a0a"
                  title="QR kod za plaćanje"
                  className="h-auto w-full max-w-[280px]"
                />
              </div>
              <div>
                <p className="text-lg font-medium">Neka gost skenira kod</p>
                <p className="mt-2 flex items-center justify-center gap-2 text-base text-muted-foreground">
                  <motion.span
                    aria-hidden
                    className="inline-flex text-primary"
                    animate={{ opacity: [0.55, 1, 0.55] }}
                    transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <FfNfc size={22} />
                  </motion.span>
                  ili prisloni mobitel
                </p>
                <p className="mt-1 flex items-center justify-center gap-2 text-base text-muted-foreground">
                  <motion.span
                    aria-hidden
                    className="size-2.5 rounded-full bg-primary"
                    animate={{ opacity: [1, 0.35, 1] }}
                    transition={{ duration: 1.4, repeat: Infinity }}
                  />
                  Čeka se plaćanje…
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCharge(null)}
                className="min-h-12 touch-manipulation px-4 text-base font-medium text-muted-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
              >
                Odustani
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-medium text-muted-foreground">Narudžba</h2>
                <button
                  type="button"
                  onClick={clearOrder}
                  className="min-h-10 touch-manipulation rounded-xl px-3 text-sm font-medium text-muted-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
                >
                  Obriši
                </button>
              </div>

              <div className="min-h-16">
                {source === "keypad" && draftCents > 0 ? (
                  <div className="flex items-center justify-between gap-3 text-lg font-medium">
                    <span>Ručni iznos</span>
                    <span className="tabular-nums">{formatKM(draftCents)}</span>
                  </div>
                ) : lines.length > 0 ? (
                  <ul className="flex flex-col gap-2">
                    {lines.map((line) => (
                      <li key={line.name} className="flex items-center gap-3">
                        <button
                          type="button"
                          aria-label={`Ukloni ${line.name}`}
                          onClick={() => decrement(line.name)}
                          className="flex size-12 touch-manipulation items-center justify-center rounded-xl bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
                        >
                          <Minus className="size-5" aria-hidden />
                        </button>
                        <span className="flex-1 text-base font-medium">
                          {line.qty}× {line.name}
                        </span>
                        <span className="text-base font-medium tabular-nums">{formatKM(line.priceCents * line.qty)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-base text-muted-foreground">Dodaj stavke ili upiši iznos.</p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2" aria-label="Tipkovnica">
                {keys.flat().map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-label={key === "back" ? "Obriši znamenku" : key === "," ? "Zarez" : key}
                    onClick={() => typeKey(key)}
                    className="flex min-h-16 touch-manipulation items-center justify-center rounded-2xl bg-background text-2xl font-medium ring-1 ring-border focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring active:bg-muted"
                  >
                    {key === "back" ? "⌫" : key}
                  </button>
                ))}
              </div>

              <Total amount={activeCents} onPointerDown={startPress} onPointerUp={endPress} onPointerCancel={endPress} />

              <button
                type="button"
                onClick={naplati}
                disabled={draftCents <= 0}
                className="flex min-h-16 touch-manipulation items-center justify-center rounded-2xl bg-primary text-xl font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-40"
              >
                Naplati
              </button>
            </>
          )}
        </section>
      </div>

      <AnimatePresence>
        {paid ? (
          <motion.div
            key="paid"
            role="status"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-success-screen px-6 pb-[env(safe-area-inset-bottom)] text-center text-success-ink"
          >
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 420, damping: 22 }}
              className="flex size-24 items-center justify-center rounded-full bg-success-ink text-success-screen"
            >
              <Check className="size-12" strokeWidth={3} aria-hidden />
            </motion.div>
            <h2 className="text-5xl font-medium tracking-tight sm:text-7xl">Plaćeno ✓</h2>
            <p className="flex flex-wrap items-center justify-center gap-2 text-balance text-2xl font-medium sm:text-3xl">
              <FfSplit size={28} className="shrink-0" aria-hidden />
              <span>
                Vama {formatKM(paid.vendorPart)} · Organizator {formatKM(paid.organizerPart)}
              </span>
            </p>
            {paid.hash ? (
              <BasescanLink href={basescanTxUrl(paid.hash)} className="text-lg">
                Pogledaj na Basescanu
              </BasescanLink>
            ) : null}
            <button
              type="button"
              onClick={newOrder}
              className="mt-2 inline-flex min-h-16 min-w-64 touch-manipulation items-center justify-center rounded-2xl bg-success-ink px-8 text-xl font-medium text-success-screen focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-success-ink"
            >
              Nova narudžba
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function Total({
  amount,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
}: {
  amount: number;
  onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
  onPointerUp: () => void;
  onPointerCancel: () => void;
}) {
  return (
    <div
      data-total
      className="select-none"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onContextMenu={(event) => event.preventDefault()}
    >
      <p className="text-sm font-medium text-muted-foreground">Ukupno</p>
      <p className="text-5xl font-medium tracking-tight tabular-nums">{formatKM(amount)}</p>
    </div>
  );
}
