"use client";

import { useState } from "react";
import { FfTopUp } from "@/components/icons";
import { LoginSheet } from "@/components/login-sheet";
import { Pattern } from "@/components/pattern";
import { TopUpSheet } from "@/components/top-up-sheet";
import { useWallet } from "@/components/wallet-provider";
import { formatKM } from "@/lib/contracts";
import { cn } from "@/lib/utils";

/**
 * `pattern` adds the Kovanica background. Only the wallet page sets it: one patterned surface per screen.
 * `compact` is the one-row version for the home page: balance on the left, Nadoplati on the right.
 */
export function BalanceCard({ pattern = false, compact = false }: { pattern?: boolean; compact?: boolean }) {
  const wallet = useWallet();
  const [topUpOpen, setTopUpOpen] = useState(false);
  const connected = wallet.status !== "logged-out";

  if (compact) {
    return (
      <>
        <section className="rounded-3xl bg-primary px-5 py-3 text-primary-foreground">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium">Stanje</p>
              <p className="text-3xl leading-tight font-medium tracking-tight tabular-nums">
                {wallet.booted ? formatKM(wallet.cents) : " "}
              </p>
            </div>
            <button
              type="button"
              onClick={() => (connected ? setTopUpOpen(true) : wallet.openLogin())}
              disabled={!wallet.booted}
              className="flex h-12 shrink-0 touch-manipulation items-center justify-center gap-2 rounded-xl bg-primary-foreground px-4 text-base font-medium text-primary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-background disabled:opacity-60"
            >
              {connected ? <FfTopUp size={20} aria-hidden /> : null}
              {!wallet.booted ? "…" : connected ? "Nadoplati" : "Prijavi se"}
            </button>
          </div>
          {wallet.settingUp ? <p className="mt-2 text-sm">Pripremam novčanik…</p> : null}
          {wallet.setupError ? <p className="mt-2 text-sm">Početni saldo nije dodan. Nadoplati ručno.</p> : null}
        </section>
        <LoginSheet />
        <TopUpSheet open={topUpOpen} onOpenChange={setTopUpOpen} />
      </>
    );
  }

  return (
    <>
      <section className={cn("rounded-3xl bg-primary px-5 py-5 text-primary-foreground", pattern && "relative overflow-hidden")}>
        {pattern ? <Pattern name="kovanica" on="orange" /> : null}
        <div className="relative">
        <p className="text-sm font-medium">Stanje</p>
        {wallet.status === "demo" ? <p className="mt-1 text-sm text-primary-foreground/80">Demo korisnik</p> : null}
        {wallet.status === "account" && wallet.address ? (
          <p className="mt-1 text-sm text-primary-foreground/80">{shortAddress(wallet.address)}</p>
        ) : null}
        <p className="mt-1 text-4xl font-medium tracking-tight tabular-nums">
          {wallet.booted ? formatKM(wallet.cents) : "\u00a0"}
        </p>
        {wallet.settingUp ? <p className="mt-2 text-sm">Pripremam novčanik…</p> : null}
        {wallet.setupError ? (
          <p className="mt-2 text-sm">Početni saldo nije dodan. Nadoplati ručno.</p>
        ) : null}
        <button
          type="button"
          onClick={() => (connected ? setTopUpOpen(true) : wallet.openLogin())}
          disabled={!wallet.booted}
          className="mt-4 flex h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-xl bg-primary-foreground text-base font-medium text-primary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-background disabled:opacity-60"
        >
          {connected ? <FfTopUp size={20} aria-hidden /> : null}
          {!wallet.booted ? "…" : connected ? "Nadoplati" : "Prijavi se"}
        </button>
        </div>
      </section>
      <LoginSheet />
      <TopUpSheet open={topUpOpen} onOpenChange={setTopUpOpen} />
    </>
  );
}

function shortAddress(address: string) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}
