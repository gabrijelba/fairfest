"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { BasescanLink } from "@/components/basescan-link";
import { AppleMark, Check, FfTopUp, GoogleMark } from "@/components/icons";
import { useWallet } from "@/components/wallet-provider";
import { basescanTxUrl, formatKM, toCents } from "@/lib/contracts";
import { txErrorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

const amounts = [10, 20, 50];

type Phase = "choose" | "processing" | "minting" | "success";

export function TopUpSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const wallet = useWallet();
  const [amount, setAmount] = useState(20);
  const [phase, setPhase] = useState<Phase>("choose");
  const [hash, setHash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setPhase("choose");
    setHash(null);
    setError(null);
  }

  function close() {
    if (phase === "processing" || phase === "minting") return;
    onOpenChange(false);
    reset();
  }

  async function pay() {
    setError(null);
    setPhase("processing");
    await wait(1500);
    setPhase("minting");
    try {
      const result = await wallet.topUp(amount);
      setHash(result.hash);
      setPhase("success");
    } catch (caught) {
      setPhase("choose");
      setError(caught instanceof Error ? caught.message : txErrorMessage(caught));
    }
  }

  if (phase === "success") {
    return (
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
          <p className="flex items-center justify-center gap-2 text-2xl font-medium tracking-tight">
            <FfTopUp size={28} aria-hidden />
            Nadoplata uspjela
          </p>
          <p className="mt-2 text-4xl font-medium tabular-nums">{formatKM(toCents(amount))}</p>
        </div>
        {hash ? (
          <BasescanLink href={basescanTxUrl(hash)} className="text-base">
            Pogledaj na Basescanu
          </BasescanLink>
        ) : (
          <p className="text-base">Demo saldo je spremljen na ovom telefonu.</p>
        )}
        <button
          type="button"
          onClick={close}
          className="flex h-14 w-full touch-manipulation items-center justify-center rounded-2xl bg-success-ink text-lg font-medium text-success-screen focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-success-ink"
        >
          Gotovo
        </button>
      </div>
    );
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
        else onOpenChange(true);
      }}
    >
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="rounded-t-3xl pb-[max(1.25rem,env(safe-area-inset-bottom))]"
        style={{ left: "50%", right: "auto", width: "min(100%, 28rem)", translate: "-50% 0" }}
      >
        {phase === "choose" ? (
          <>
            <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-border" />
            <SheetHeader className="px-5 pt-4">
              <SheetTitle className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
                <FfTopUp size={24} aria-hidden />
                Nadoplata
              </SheetTitle>
              <SheetDescription className="text-base">Odaberi iznos, pa plati.</SheetDescription>
            </SheetHeader>
            <div className="grid grid-cols-3 gap-2 px-5">
              {amounts.map((value) => {
                const selected = amount === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setAmount(value)}
                    className={cn(
                      "h-14 touch-manipulation rounded-2xl text-lg font-semibold tabular-nums focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring",
                      selected ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
                    )}
                  >
                    {value} KM
                  </button>
                );
              })}
            </div>
            <div className="flex flex-col gap-3 px-5 pt-4">
              <button
                type="button"
                aria-label="Apple Pay"
                onClick={() => void pay()}
                className="flex h-14 touch-manipulation items-center justify-center gap-2 rounded-2xl bg-pay-apple text-base font-semibold text-pay-apple-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
              >
                <AppleMark />
                Pay
              </button>
              <button
                type="button"
                aria-label="Google Pay"
                onClick={() => void pay()}
                className="flex h-14 touch-manipulation items-center justify-center gap-2 rounded-2xl border border-border bg-pay-google text-base font-semibold text-pay-google-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
              >
                <GoogleMark />
                Pay
              </button>
              {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-5 px-5 py-12 text-center">
            <div className="size-16 animate-spin rounded-full border-4 border-muted border-t-primary" />
            <p className="text-lg font-semibold">
              {phase === "processing" ? "Obrađujem plaćanje…" : "Dodajem saldo…"}
            </p>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <motion.div
                className="h-full bg-primary"
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: 1.5, ease: "linear" }}
              />
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
