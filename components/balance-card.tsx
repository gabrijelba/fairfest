"use client";

import { useState } from "react";
import { FfTopUp } from "@/components/icons";
import { LoginSheet } from "@/components/login-sheet";
import { TopUpSheet } from "@/components/top-up-sheet";
import { useWallet } from "@/components/wallet-provider";
import { formatKM } from "@/lib/contracts";

export function BalanceCard() {
  const wallet = useWallet();
  const [topUpOpen, setTopUpOpen] = useState(false);
  const connected = wallet.status !== "logged-out";

  return (
    <>
      <section className="rounded-3xl bg-primary px-5 py-5 text-primary-foreground">
        <p className="text-sm font-semibold">Stanje</p>
        {wallet.status === "demo" ? <p className="mt-1 text-sm text-primary-foreground/80">Demo korisnik</p> : null}
        {wallet.status === "account" && wallet.address ? (
          <p className="mt-1 text-sm text-primary-foreground/80">{shortAddress(wallet.address)}</p>
        ) : null}
        <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">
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
          className="mt-4 flex h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-xl bg-primary-foreground text-base font-semibold text-primary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-background disabled:opacity-60"
        >
          {connected ? <FfTopUp size={20} aria-hidden /> : null}
          {!wallet.booted ? "…" : connected ? "Nadoplati" : "Prijavi se"}
        </button>
      </section>
      <LoginSheet />
      <TopUpSheet open={topUpOpen} onOpenChange={setTopUpOpen} />
    </>
  );
}

function shortAddress(address: string) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}
