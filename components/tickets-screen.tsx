"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import { BasescanLink } from "@/components/basescan-link";
import { Check, FfPay, FfTicket } from "@/components/icons";
import { LoginSheet } from "@/components/login-sheet";
import { Pattern } from "@/components/pattern";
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
import { cn } from "@/lib/utils";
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
  const hasTickets = tickets.length > 0;

  useEffect(() => {
    if (freshId === null) return;
    // inline "center": in a row of several tickets the new one slides into view.
    document
      .getElementById(`ticket-${freshId}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start", inline: "center" });
  }, [freshId, tickets]);

  function startBuy(festival: Festival, type: TicketType) {
    if (!wallet.address) {
      wallet.openLogin();
      return;
    }
    setOffer({ festival, type });
  }

  return (
    <div className="flex flex-1 flex-col gap-6 px-4 pt-6 pb-8">
      <h1 className="text-3xl leading-[1.1] font-medium tracking-[-0.03em]">Ulaznice</h1>

      {/* Owned tickets come first. Without any, the area under the title carries the Znak pattern
          down to the bottom nav (one patterned surface per screen). */}
      <div
        className={cn(
          "relative flex flex-1 flex-col gap-8",
          !hasTickets && "-mx-4 -mb-8 overflow-hidden px-4 pb-8",
        )}
      >
        {!hasTickets ? <Pattern name="znak" soft /> : null}

        {hasTickets ? (
          <TicketRow tickets={tickets} freshId={freshId} />
        ) : (
          <section className="relative flex items-start gap-4 rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
            <FfTicket size={28} className="mt-0.5 shrink-0" aria-hidden />
            <div className="min-w-0">
              <h2 className="text-xl leading-[1.1] font-medium tracking-[-0.03em]">Još nemaš ulaznica</h2>
              <p className="mt-1 text-base text-muted-foreground">Kad kupiš ulaznicu, čekat će te ovdje.</p>
            </div>
          </section>
        )}

        <section aria-labelledby="kupi-naslov" className="relative flex flex-col gap-3">
          <h2 id="kupi-naslov" className="text-xl leading-[1.1] font-medium tracking-[-0.03em]">
            Kupi ulaznicu
          </h2>
          {upcoming.length === 0 ? (
            <p className="rounded-2xl bg-muted px-4 py-5 text-base text-muted-foreground">
              Nema ulaznica za nadolazeće festivale.
            </p>
          ) : (
            upcoming.map((festival) => (
              <article
                key={festival.slug}
                id={`kupi-${festival.slug}`}
                className="scroll-mt-6 overflow-hidden rounded-3xl bg-card ring-1 ring-foreground/10"
              >
                <div
                  aria-hidden
                  className="h-28 bg-cover"
                  style={{
                    backgroundImage: `url(${festival.heroImage})`,
                    backgroundPosition: festival.heroFocus ?? "50% 50%",
                  }}
                />
                <div className="px-4 pt-3 pb-1">
                  <h3 className="text-lg leading-[1.1] font-medium tracking-[-0.03em]">{festival.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatDateRange(festival.dateFrom, festival.dateTo)} · {festival.location}
                  </p>
                  <ul className="mt-2 divide-y divide-border">
                    {festival.ticketTypes?.map((type) => {
                      const price = formatKM(type.priceKM);
                      return (
                        <li key={type.id} className="flex items-center justify-between gap-3 py-3">
                          <span className="min-w-0 flex-1 text-base font-medium">{type.name}</span>
                          <button
                            type="button"
                            disabled={!wallet.booted}
                            aria-label={
                              wallet.address
                                ? `Kupi ulaznicu ${type.name}, ${price}`
                                : `Prijavi se za kupnju: ${type.name}, ${price}`
                            }
                            onClick={() => startBuy(festival, type)}
                            className="flex h-12 min-w-[7.5rem] shrink-0 touch-manipulation items-center justify-center rounded-xl bg-primary px-4 text-base font-medium whitespace-nowrap text-primary-foreground tabular-nums focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-60"
                          >
                            {wallet.booted ? (wallet.address ? price : "Prijavi se") : "…"}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </article>
            ))
          )}
        </section>
      </div>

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

/** One ticket full width, several in a snapping row with the next one peeking in. Dots are decoration. */
function TicketRow({ tickets, freshId }: { tickets: OwnedTicket[]; freshId: number | null }) {
  const [active, setActive] = useState(0);
  const several = tickets.length > 1;

  function onScroll(event: React.UIEvent<HTMLUListElement>) {
    const list = event.currentTarget;
    const first = list.firstElementChild as HTMLElement | null;
    if (!first) return;
    const step = first.offsetWidth + 12;
    setActive(Math.min(tickets.length - 1, Math.max(0, Math.round(list.scrollLeft / step))));
  }

  return (
    <section aria-label="Moje ulaznice" className="relative">
      <ul
        onScroll={onScroll}
        className={cn(
          "-mx-4 -my-1 flex gap-3 px-4 py-1",
          several &&
            "snap-x snap-mandatory scroll-px-4 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        )}
      >
        {tickets.map((ticket) => (
          <li
            key={ticket.tokenId}
            className={cn("shrink-0", several ? "w-[calc(100%-24px)] snap-start" : "w-full")}
          >
            <TicketPass ticket={ticket} fresh={ticket.tokenId === freshId} />
          </li>
        ))}
      </ul>
      {several ? (
        <div aria-hidden className="mt-3 flex justify-center gap-1.5">
          {tickets.map((ticket, index) => (
            <span
              key={ticket.tokenId}
              className={cn(
                "h-1.5 rounded-full bg-foreground transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                index === active ? "w-5" : "w-1.5 opacity-30",
              )}
            />
          ))}
        </div>
      ) : null}
    </section>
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
          <p className="text-2xl font-medium tracking-tight">Ulaznica je tvoja</p>
          <p className="mt-2 text-lg font-medium">{offer.type.name}</p>
          <p className="mt-1 text-3xl font-medium tabular-nums">{price}</p>
        </div>
        {minted.hash ? (
          <BasescanLink href={basescanTxUrl(minted.hash)} className="text-base">
            Pogledaj na Basescanu
          </BasescanLink>
        ) : (
          <p className="text-base">Demo ulaznica je spremljena na ovom telefonu.</p>
        )}
        <button
          type="button"
          onClick={onClose}
          className="flex h-14 w-full touch-manipulation items-center justify-center rounded-2xl bg-success-ink text-lg font-medium text-success-screen focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-success-ink"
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
              <SheetTitle className="text-2xl font-medium tracking-tight">Plaćanje karticom</SheetTitle>
              <SheetDescription className="text-base">
                {offer.type.name} · {offer.festival.name}
              </SheetDescription>
            </SheetHeader>
            <div className="mx-5 overflow-hidden rounded-2xl bg-foreground px-4 py-4 text-background">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium tracking-wide">FAIRFEST</p>
                <p className="text-xs font-medium tracking-widest opacity-70">KARTICA</p>
              </div>
              <div className="mt-5 h-8 w-11 rounded-md bg-[#e2b15a]" aria-hidden />
              <p className="mt-5 font-mono text-lg tracking-[0.18em]">•••• •••• •••• 4242</p>
              <div className="mt-4 flex justify-between text-xs font-medium tracking-wide opacity-80">
                <span>DEMO KORISNIK</span>
                <span>12/28</span>
              </div>
            </div>
            <div className="flex flex-col gap-3 px-5">
              <p className="text-center text-3xl font-medium tabular-nums">{price}</p>
              <button
                type="button"
                onClick={() => void pay()}
                className="flex h-14 touch-manipulation items-center justify-center gap-2 rounded-2xl bg-primary text-lg font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
              >
                <FfPay size={22} aria-hidden />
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
              <p className="text-lg font-medium">
                {phase === "processing" ? "Obrađujem plaćanje…" : "Izdajem ulaznicu…"}
              </p>
              <p className="mt-2 text-3xl font-medium tabular-nums">{price}</p>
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
