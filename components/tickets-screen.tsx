"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import { Check } from "@/components/icons";
import { LoginSheet } from "@/components/login-sheet";
import { TicketPass } from "@/components/ticket-pass";
import { useWallet } from "@/components/wallet-provider";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { Festival } from "@/data";
import { basescanTxUrl } from "@/lib/contracts";
import { txErrorMessage } from "@/lib/errors";
import { formatDateRange, formatKM } from "@/lib/format";
import {
  rememberTicket,
  readTickets,
  serverTickets,
  subscribeTickets,
  upcomingTicketFestivals,
  type OwnedTicket,
} from "@/lib/tickets";

type TicketType = NonNullable<Festival["ticketTypes"]>[number];
type Offer = { festival: Festival; type: TicketType };
type Phase = "choose" | "processing" | "minting" | "success";

function useOwnedTickets() {
  return useSyncExternalStore(subscribeTickets, readTickets, serverTickets);
}

export function TicketsScreen() {
  const wallet = useWallet();
  const tickets = useOwnedTickets();
  const upcoming = upcomingTicketFestivals();
  const [offer, setOffer] = useState<Offer | null>(null);
  const [freshId, setFreshId] = useState<number | null>(null);

  useEffect(() => {
    if (freshId === null) return;
    document.getElementById(`ticket-${freshId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [freshId, tickets]);

  function startBuy(festival: Festival, type: TicketType) {
    if (!wallet.address) {
      wallet.openLogin();
      return;
    }
    setOffer({ festival, type });
  }

  return (
    <div className="flex flex-col gap-8 px-4 pt-6 pb-8">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Ulaznice</h1>
        <p className="text-base text-muted-foreground">Kupi ulaznicu ili pokaži QR na ulazu.</p>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold tracking-tight">Kupi ulaznicu</h2>
        {upcoming.length === 0 ? (
          <p className="rounded-2xl bg-muted px-4 py-5 text-base text-muted-foreground">
            Nema ulaznica za nadolazeće festivale.
          </p>
        ) : (
          upcoming.map((festival) => (
            <div key={festival.slug} className="overflow-hidden rounded-3xl bg-card ring-1 ring-foreground/10">
              <div
                aria-hidden
                className="h-28 bg-cover bg-center"
                style={{ backgroundImage: `url(${festival.heroImage})` }}
              />
              <div className="flex flex-col gap-3 p-4">
                <div>
                  <h3 className="text-lg font-semibold tracking-tight">{festival.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {formatDateRange(festival.dateFrom, festival.dateTo)} · {festival.location}
                  </p>
                </div>
                {festival.ticketTypes?.map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    disabled={!wallet.booted}
                    onClick={() => startBuy(festival, type)}
                    className="flex touch-manipulation flex-col gap-3 rounded-2xl bg-muted p-4 text-left focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-60"
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span className="min-w-0 flex-1 text-lg font-semibold">{type.name}</span>
                      <span className="shrink-0 text-lg font-semibold whitespace-nowrap tabular-nums">
                        {formatKM(type.priceKM)}
                      </span>
                    </span>
                    <span className="flex h-12 items-center justify-center rounded-xl bg-primary text-base font-semibold text-primary-foreground">
                      {wallet.booted ? (wallet.address ? "Kupi" : "Prijavi se") : "…"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold tracking-tight">Moje ulaznice</h2>
        {tickets.length === 0 ? (
          <p className="rounded-2xl bg-muted px-4 py-5 text-base text-muted-foreground">
            Još nemaš ulaznica. Kupi jednu iznad.
          </p>
        ) : (
          tickets.map((ticket) => (
            <TicketPass key={ticket.tokenId} ticket={ticket} fresh={ticket.tokenId === freshId} />
          ))
        )}
      </section>

      <LoginSheet />
      {offer && wallet.address ? (
        <BuyTicketSheet
          offer={offer}
          address={wallet.address}
          onClose={() => setOffer(null)}
          onMinted={setFreshId}
        />
      ) : null}
    </div>
  );
}

function BuyTicketSheet({
  offer,
  address,
  onClose,
  onMinted,
}: {
  offer: Offer;
  address: `0x${string}`;
  onClose: () => void;
  onMinted: (tokenId: number) => void;
}) {
  const price = formatKM(offer.type.priceKM);
  const [phase, setPhase] = useState<Phase>("choose");
  const [error, setError] = useState<string | null>(null);
  const [minted, setMinted] = useState<OwnedTicket | null>(null);
  const paying = useRef(false);

  function close() {
    if (phase === "processing" || phase === "minting") return;
    onClose();
  }

  async function pay() {
    if (paying.current) return;
    paying.current = true;
    setError(null);
    setPhase("processing");
    await wait(1500);
    setPhase("minting");
    try {
      const response = await fetch("/api/tickets/buy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, typeId: offer.type.id }),
      });
      const body = (await response.json().catch(() => null)) as { error?: unknown; tokenId?: unknown; hash?: unknown } | null;
      const tokenId = Number(body?.tokenId);
      if (!response.ok || !Number.isSafeInteger(tokenId) || tokenId <= 0) {
        throw new Error(typeof body?.error === "string" ? body.error : txErrorMessage());
      }
      const hash = typeof body?.hash === "string" && /^0x[0-9a-fA-F]{64}$/.test(body.hash) ? body.hash : null;
      const ticket: OwnedTicket = {
        tokenId,
        typeId: offer.type.id,
        festivalSlug: offer.festival.slug,
        hash,
      };
      rememberTicket(ticket);
      setMinted(ticket);
      setPhase("success");
      onMinted(tokenId);
    } catch (caught) {
      paying.current = false;
      setPhase("choose");
      setError(caught instanceof Error ? caught.message : txErrorMessage(caught));
    }
  }

  if (phase === "success" && minted) {
    return (
      <div className="fixed inset-y-0 left-1/2 z-50 flex w-full max-w-md -translate-x-1/2 flex-col items-center justify-center gap-5 bg-background px-6 text-center">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 420, damping: 22 }}
          className="flex size-24 items-center justify-center rounded-full bg-primary text-primary-foreground"
        >
          <Check className="size-12" strokeWidth={3} aria-hidden />
        </motion.div>
        <div>
          <p className="text-2xl font-semibold tracking-tight">Ulaznica je tvoja</p>
          <p className="mt-2 text-lg font-semibold">{offer.type.name}</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">{price}</p>
        </div>
        {minted.hash ? (
          <a
            href={basescanTxUrl(minted.hash)}
            target="_blank"
            rel="noreferrer"
            className="text-base font-semibold text-primary underline-offset-4 hover:underline"
          >
            Pogledaj na Basescanu
          </a>
        ) : (
          <p className="text-base text-muted-foreground">Demo ulaznica je spremljena na ovom telefonu.</p>
        )}
        <button
          type="button"
          onClick={onClose}
          className="flex h-14 w-full touch-manipulation items-center justify-center rounded-2xl bg-primary text-lg font-semibold text-primary-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          Gotovo
        </button>
      </div>
    );
  }

  return (
    <Sheet
      open
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="max-h-[92dvh] overflow-y-auto rounded-t-3xl pb-[max(1.75rem,env(safe-area-inset-bottom))]"
        style={{ left: "50%", right: "auto", width: "min(100%, 28rem)", translate: "-50% 0" }}
      >
        {phase === "choose" ? (
          <>
            <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-border" />
            <SheetHeader className="px-5 pt-4">
              <SheetTitle className="text-2xl font-semibold tracking-tight">Plaćanje karticom</SheetTitle>
              <SheetDescription className="text-base">
                {offer.type.name} · {offer.festival.name}
              </SheetDescription>
            </SheetHeader>
            <div className="mx-5 overflow-hidden rounded-2xl bg-foreground px-4 py-4 text-background">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold tracking-wide">FAIRFEST</p>
                <p className="text-xs font-semibold tracking-widest opacity-70">KARTICA</p>
              </div>
              <div className="mt-5 h-8 w-11 rounded-md bg-[#e2b15a]" aria-hidden />
              <p className="mt-5 font-mono text-lg tracking-[0.18em]">•••• •••• •••• 4242</p>
              <div className="mt-4 flex justify-between text-xs font-semibold tracking-wide opacity-80">
                <span>DEMO KORISNIK</span>
                <span>12/28</span>
              </div>
            </div>
            <div className="flex flex-col gap-3 px-5">
              <p className="text-center text-3xl font-semibold tabular-nums">{price}</p>
              <button
                type="button"
                onClick={() => void pay()}
                className="flex h-14 touch-manipulation items-center justify-center rounded-2xl bg-primary text-lg font-semibold text-primary-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
              >
                Plati {price}
              </button>
              {error ? (
                <p className="text-sm font-medium text-destructive" role="alert">
                  {error}
                </p>
              ) : null}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-5 px-5 py-12 text-center">
            <div className="size-16 animate-spin rounded-full border-4 border-muted border-t-primary" />
            <div>
              <p className="text-lg font-semibold">
                {phase === "processing" ? "Obrađujem plaćanje…" : "Izdajem ulaznicu…"}
              </p>
              <p className="mt-2 text-3xl font-semibold tabular-nums">{price}</p>
            </div>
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
