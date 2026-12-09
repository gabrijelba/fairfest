"use client";

import { Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import { usePathname, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import type { Account } from "thirdweb/wallets";
import { FfOffline, FfRefund, FfReminder, FfSponsor, FfTopUp } from "@/components/icons";
import { useWallet } from "@/components/wallet-provider";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  markQueueError,
  markQueueSynced,
  readOffline,
  readQueue,
  removeQueued,
  serverOffline,
  serverQueue,
  setOffline,
  subscribeDemo,
  type QueueEntry,
} from "@/lib/demo-panel";
import { formatKM, toCents, WELCOME_KM } from "@/lib/contracts";
import { txErrorMessage } from "@/lib/errors";
import { rememberPayment } from "@/lib/payment-history";
import { submitFestivalPayment } from "@/lib/submit-payment";

export function DemoBanner() {
  const offline = useSyncExternalStore(subscribeDemo, readOffline, serverOffline);
  if (!offline) return null;
  return (
    <p className="flex items-center gap-2 bg-[#1F3A5F] px-4 py-2 text-sm font-normal text-[#ffffff]">
      <FfOffline size={18} className="shrink-0" aria-hidden />
      Nema mreže · plaćanja se spremaju na mobitel
    </p>
  );
}

export function QueueRow({ item }: { item: QueueEntry }) {
  const synced = item.phase === "done";
  return (
    <motion.li
      layout
      initial={false}
      animate={{
        backgroundColor: synced ? "#B8F200" : "rgba(0,0,0,0)",
        color: synced ? "#003D00" : "var(--foreground)",
      }}
      transition={{ duration: 0.35 }}
      className="flex items-center justify-between gap-3 rounded-2xl px-3 py-3"
    >
      <div className="min-w-0">
        <p className="truncate font-medium">{item.vendorName}</p>
        {synced ? (
          <p className="mt-1 text-sm">Sinkronizirano ✓</p>
        ) : (
          <p className="mt-1">
            <span className="inline-flex rounded-full bg-[#1F3A5F] px-2 py-0.5 text-xs font-medium text-[#ffffff]">
              Na čekanju
            </span>
          </p>
        )}
        {item.error ? <p className="mt-1 text-sm text-destructive">{item.error}</p> : null}
      </div>
      <p className="shrink-0 font-medium tabular-nums">{formatKM(item.cents)}</p>
    </motion.li>
  );
}

const FLUSH_TIMEOUT_MS = 90_000;
let flushing = false;

export async function flushQueue(walletCtx: {
  status: "logged-out" | "demo" | "account";
  account: Account | undefined;
  payerAddress?: `0x${string}` | null;
  deductDemo: (cents: number) => void;
  refreshBalance: () => Promise<void>;
}) {
  if (flushing || readOffline() || readQueue().length === 0) return;
  flushing = true;
  try {
    const pending = readQueue();
    for (const item of pending) {
      if (readOffline()) break;
      try {
        const hash = await withTimeout(
          submitFestivalPayment({
            draft: { vendorId: item.vendorId, amount: item.cents, orderId: item.id },
            status: walletCtx.status,
            account: walletCtx.account,
            payerAddress: walletCtx.payerAddress,
            deductDemo: walletCtx.deductDemo,
            refreshBalance: walletCtx.refreshBalance,
          }),
          FLUSH_TIMEOUT_MS,
        );
        markQueueSynced(item.id);
        await wait(900);
        rememberPayment({
          orderId: item.id,
          vendorId: item.vendorId,
          vendorName: item.vendorName,
          amount: item.cents,
          hash,
          at: Date.now(),
        });
        removeQueued(item.id);
      } catch (caught) {
        const message = caught instanceof Error && caught.message ? caught.message : txErrorMessage(caught);
        markQueueError(item.id, message);
      }
    }
  } finally {
    flushing = false;
  }
}

export function DemoPanel({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const wallet = useWallet();
  const queue = useSyncExternalStore(subscribeDemo, readQueue, serverQueue);
  const offline = useSyncExternalStore(subscribeDemo, readOffline, serverOffline);
  const noticeTimer = useRef<number | null>(null);
  const [adding, setAdding] = useState(false);
  const openPanel = useCallback(() => onOpenChange(true), [onOpenChange]);

  function toggleOffline() {
    setOffline(!offline);
  }

  async function addFifty() {
    if (adding) return;
    setAdding(true);
    try {
      await wallet.topUp(50);
      toast("Dodano 50,00 KM");
    } catch (caught) {
      toast(caught instanceof Error ? caught.message : txErrorMessage(caught));
    } finally {
      setAdding(false);
    }
  }

  function sendNotice() {
    if (noticeTimer.current != null) return;
    noticeTimer.current = window.setTimeout(() => {
      noticeTimer.current = null;
      toast("Carlsberg Beer & Craft Zona", {
        description: "−20% na točeno pivo sljedećih sat vremena · Happy Hour zona",
        icon: <FfSponsor size={20} />,
        classNames: {
          title: "font-sans !font-medium !text-popover-foreground",
          description: "font-sans !font-normal !text-[14px] !leading-[1.4] !text-navy !opacity-100",
        },
      });
      navigator.vibrate?.(200);
    }, 1500);
  }

  /** Clears history, tickets, queue and settings, but keeps who is logged in. */
  function resetDemo() {
    try {
      const demoUser = localStorage.getItem("fairfest-demo") === "1";
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith("fairfest") || keepOnReset(key)) continue;
        localStorage.removeItem(key);
      }
      // A demo visitor stays logged in and starts again from the welcome balance.
      if (demoUser) localStorage.setItem("fairfest-demo-cents", String(toCents(WELCOME_KM)));
    } catch {
      // Ignore a blocked storage API and still leave the demo.
    }
    window.location.assign("/");
  }

  return (
    <>
      <Suspense fallback={null}>
        <DemoQuery onOpen={openPanel} />
      </Suspense>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="max-h-[min(92dvh,40rem)] overflow-y-auto rounded-t-3xl pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          style={{ left: "50%", right: "auto", width: "min(100%, 28rem)", translate: "-50% 0" }}
        >
          <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-border" />
          <SheetHeader className="px-5 pt-4">
            <SheetTitle className="text-2xl font-medium tracking-tight">Demo panel</SheetTitle>
            <SheetDescription className="text-sm font-normal">Demo dan: 4. 8. 2026.</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-2 px-5">
            <button
              type="button"
              role="switch"
              aria-checked={offline}
              onClick={() => void toggleOffline()}
              className="flex h-12 w-full touch-manipulation items-center justify-between gap-3 rounded-2xl bg-muted px-4 text-base font-medium focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
            >
              <span className="flex items-center gap-2">
                <FfOffline size={22} aria-hidden />
                Offline način
              </span>
              <span
                aria-hidden
                className="relative shrink-0 rounded-full"
                style={{ width: 44, height: 24, backgroundColor: offline ? "#1F3A5F" : "#E5E0DA" }}
              >
                <span
                  className="absolute rounded-full bg-white"
                  style={{
                    width: 20,
                    height: 20,
                    top: 2,
                    left: 2,
                    transform: offline ? "translateX(20px)" : "translateX(0)",
                  }}
                />
              </span>
            </button>
            {queue.length > 0 ? (
              <ul className="flex flex-col">
                {queue.map((item) => (
                  <QueueRow key={item.id} item={item} />
                ))}
              </ul>
            ) : null}
            <button
              type="button"
              onClick={() => void addFifty()}
              disabled={!wallet.booted || adding}
              className="flex h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-2xl bg-card text-base font-medium ring-1 ring-foreground/10 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-40"
            >
              <FfTopUp size={22} aria-hidden />
              Dodaj 50 KM
            </button>
            <button
              type="button"
              onClick={sendNotice}
              className="flex h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-2xl bg-card text-base font-medium ring-1 ring-foreground/10 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
            >
              <FfReminder size={22} aria-hidden />
              Pošalji obavijest
            </button>
            <button
              type="button"
              onClick={resetDemo}
              className="flex h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-2xl bg-card text-base font-medium ring-1 ring-foreground/10 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
            >
              <FfRefund size={22} aria-hidden />
              Reset demo
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function DemoQuery({ onOpen }: { onOpen: () => void }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const demo = params.get("demo");
  useEffect(() => {
    if (demo === "1") onOpen();
  }, [demo, pathname, onOpen]);
  return null;
}

/** Login and account setup survive a reset; Google login itself lives in thirdweb's own keys. */
function keepOnReset(key: string) {
  return key === "fairfest-demo" || key.startsWith("fairfest-setup:") || key.startsWith("fairfest-profile:");
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withTimeout<T>(work: Promise<T>, ms: number) {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Nešto je pošlo po zlu, pokušaj ponovno")), ms);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
