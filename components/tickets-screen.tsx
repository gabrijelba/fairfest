"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import { Check, CreditCard, FfPay, FfTicket, XIcon } from "@/components/icons";
import { LoginSheet } from "@/components/login-sheet";
import { ACCENT, Detail, EDGE, INK, MUTED, PAPER, Perforation, TicketPhoto, TRACK } from "@/components/ticket-paper";
import { TicketPass } from "@/components/ticket-pass";
import { useWallet } from "@/components/wallet-provider";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { getProgram, type Festival } from "@/data";
import { txErrorMessage } from "@/lib/errors";
import { formatClock, formatDateRange, formatKM } from "@/lib/format";
import { readProfile, serverProfile, shortAddress, subscribeProfiles } from "@/lib/profile";
import { cn } from "@/lib/utils";
import {
  rememberTicket,
  readTickets,
  serverTickets,
  subscribeTickets,
  upcomingTicketFestivals,
  type OwnedTicket,
} from "@/lib/tickets";

type TicketType = NonNullable<Festival["ticketTypes"]>[number];
type Phase = "choose" | "processing" | "minting" | "success";
type Tab = "moje" | "kupi";

function cityOf(location: string) {
  return location.split(",").pop()?.trim() || location;
}

function cheapestKM(festival: Festival) {
  const prices = festival.ticketTypes?.map((type) => type.priceKM) ?? [];
  return prices.length ? Math.min(...prices) : 0;
}

function useOwnedTickets() {
  return useSyncExternalStore(subscribeTickets, readTickets, serverTickets);
}

export function TicketsScreen() {
  const wallet = useWallet();
  const tickets = useOwnedTickets();
  const upcoming = upcomingTicketFestivals();
  const [chosen, setChosen] = useState<Tab | null>(null);
  const [buying, setBuying] = useState<Festival | null>(null);
  const [pendingSlug, setPendingSlug] = useState<string | null>(null);
  const [freshId, setFreshId] = useState<number | null>(null);
  const hashHandled = useRef(false);
  const hasTickets = tickets.length > 0;
  const tab = chosen ?? (hasTickets ? "moje" : "kupi");
  const empty = tab === "moje" && !hasTickets;

  useEffect(() => {
    if (freshId === null) return;
    // inline "center": in a row of several tickets the new one slides into view.
    document
      .getElementById(`ticket-${freshId}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start", inline: "center" });
  }, [freshId, tickets]);

  function openPurchase(festival: Festival) {
    if (!wallet.address) {
      setPendingSlug(festival.slug);
      wallet.openLogin();
      return;
    }
    setPendingSlug(null);
    setBuying(festival);
  }

  useEffect(() => {
    if (!pendingSlug) return;
    if (wallet.address) {
      const festival = upcomingTicketFestivals().find((item) => item.slug === pendingSlug);
      setPendingSlug(null);
      if (festival) setBuying(festival);
      return;
    }
    if (!wallet.loginOpen && !wallet.connecting) setPendingSlug(null);
  }, [pendingSlug, wallet.address, wallet.loginOpen, wallet.connecting]);

  useEffect(() => {
    if (!wallet.booted || hashHandled.current) return;
    const hash = window.location.hash;
    if (!hash.startsWith("#kupi-")) return;
    hashHandled.current = true;
    const slug = hash.slice("#kupi-".length);
    setChosen("kupi");
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    const festival = upcomingTicketFestivals().find((item) => item.slug === slug);
    if (!festival) return;
    if (!wallet.address) {
      setPendingSlug(festival.slug);
      wallet.openLogin();
      return;
    }
    setBuying(festival);
  }, [wallet.booted, wallet.address, wallet.openLogin]);

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-6 pb-8">
      <h1 className="text-3xl leading-[1.1] font-medium tracking-[-0.03em]">Ulaznice</h1>

      <div role="tablist" aria-label="Ulaznice" className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
        {(
          [
            { id: "moje", label: "Moje" },
            { id: "kupi", label: "Kupi" },
          ] as const
        ).map((item) => {
          const selected = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={cn(
                "inline-flex h-12 touch-manipulation items-center justify-center gap-2 rounded-xl text-base font-medium focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring",
                selected ? "bg-background text-foreground shadow-sm" : "text-muted-foreground",
              )}
              onClick={() => setChosen(item.id)}
            >
              {item.label}
              {item.id === "moje" && tickets.length > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-foreground px-1.5 text-xs font-medium text-background tabular-nums">
                  {tickets.length}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* The Znak pattern sits only behind the empty "Moje" card. */}
      <div
        className={cn(
          "relative flex flex-1 flex-col",
          empty && "-mx-4 -mb-8 overflow-hidden px-4 pb-8",
        )}
      >

        {tab === "moje" ? (
          hasTickets ? (
            <TicketRow tickets={tickets} freshId={freshId} />
          ) : (
            <EmptyTickets onBrowse={() => setChosen("kupi")} />
          )
        ) : upcoming.length === 0 ? (
          <p className="rounded-2xl bg-muted px-4 py-5 text-base text-muted-foreground">
            Nema ulaznica za nadolazeće festivale.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {upcoming.map((festival) => (
              <li key={festival.slug}>
                <OfferTicket festival={festival} onOpen={() => wallet.booted && openPurchase(festival)} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <LoginSheet />
      {buying && wallet.address ? (
        <BuyTicketSheet
          festival={buying}
          address={wallet.address}
          onClose={() => setBuying(null)}
          onDone={(tokenId) => {
            setBuying(null);
            setChosen("moje");
            setFreshId(tokenId);
          }}
        />
      ) : null}
    </div>
  );
}

function EmptyTickets({ onBrowse }: { onBrowse: () => void }) {
  return (
    <article
      className={cn("relative z-10 mt-[120px] overflow-hidden rounded-[26px]", EDGE)}
      style={{ backgroundColor: PAPER, color: INK }}
    >
      <div className="flex flex-col items-start gap-2.5 px-5 pt-[26px] pb-4">
        <FfTicket size={36} />
        <h2 className="text-[22px] leading-[26px] font-medium tracking-[-0.03em]">Još nemaš ulaznica</h2>
        <p className="text-base" style={{ color: MUTED }}>
          Kad kupiš ulaznicu, čekat će te ovdje.
        </p>
      </div>
      <Perforation />
      <div className="px-5 pt-2.5 pb-5">
        <button
          type="button"
          onClick={onBrowse}
          className="flex h-14 w-full touch-manipulation items-center justify-center rounded-full bg-primary text-lg font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          Pogledaj ponudu
        </button>
      </div>
    </article>
  );
}

function OfferTicket({ festival, onOpen }: { festival: Festival; onOpen: () => void }) {
  const price = formatKM(cheapestKM(festival));
  const city = cityOf(festival.location);

  return (
    <motion.button
      type="button"
      id={`kupi-${festival.slug}`}
      whileTap={{ scale: 0.98 }}
      aria-label={`${festival.name}, ulaznice od ${price}`}
      onClick={onOpen}
      className={cn(
        "relative flex min-h-32 w-full scroll-mt-6 touch-manipulation items-stretch overflow-hidden rounded-[26px] text-left focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring",
        EDGE,
      )}
      style={{ backgroundColor: PAPER, color: INK }}
    >
      <div
        aria-hidden
        className="m-[7px] h-28 w-20 shrink-0 self-center rounded-[18px] bg-cover min-[375px]:w-24"
        style={{
          backgroundColor: "#1f3a5f",
          backgroundImage: `url(${festival.heroImage})`,
          backgroundPosition: festival.heroFocus ?? "50% 50%",
        }}
      />
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 py-3.5 pr-2.5 pl-1.5">
        <span className="text-[17px] leading-5 font-medium tracking-[-0.02em]">{festival.name}</span>
        <span className="text-[13px] leading-[17px]" style={{ color: MUTED }}>
          {formatDateRange(festival.dateFrom, festival.dateTo)} · {city}
        </span>
      </span>
      <span className="my-4 flex w-[104px] shrink-0 flex-col items-center justify-center gap-2 border-l-2 border-dashed border-[#bdbdbd]">
        <span className="text-center text-[15px] leading-[18px] font-medium">
          <span className="block text-[13px] leading-[17px] font-normal" style={{ color: MUTED }}>
            od
          </span>
          {price}
        </span>
        <span
          className="inline-flex h-9 items-center rounded-full px-[18px] text-[15px] leading-9 font-medium text-white"
          style={{ backgroundColor: ACCENT }}
        >
          Kupi
        </span>
      </span>
      <span
        aria-hidden
        className={cn("pointer-events-none absolute top-[-10px] right-[94px] size-5 rounded-full", EDGE)}
        style={{ backgroundColor: "var(--background)" }}
      />
      <span
        aria-hidden
        className={cn("pointer-events-none absolute bottom-[-10px] right-[94px] size-5 rounded-full", EDGE)}
        style={{ backgroundColor: "var(--background)" }}
      />
    </motion.button>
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

function openingLabel(festival: Festival) {
  const opening = getProgram(festival.slug).find((item) => item.start.startsWith(festival.dateFrom));
  return opening ? formatClock(opening.start) : null;
}

function useTicketOwner() {
  const wallet = useWallet();
  const profile = useSyncExternalStore(subscribeProfiles, () => readProfile(wallet.address), serverProfile);
  return (
    profile?.name ||
    (wallet.status !== "account" || !wallet.address ? "Demo korisnik" : shortAddress(wallet.address))
  );
}

function BuyTicketSheet({
  festival,
  initialType,
  address,
  onClose,
  onDone,
}: {
  festival: Festival;
  initialType?: TicketType;
  address: `0x${string}`;
  onClose: () => void;
  onDone: (tokenId: number) => void;
}) {
  const types = festival.ticketTypes ?? [];
  const [typeId, setTypeId] = useState(() => {
    if (initialType && types.some((item) => item.id === initialType.id)) return initialType.id;
    return types[0]?.id ?? 0;
  });
  const type = types.find((item) => item.id === typeId) ?? types[0];
  const price = formatKM(type?.priceKM ?? 0);
  const [phase, setPhase] = useState<Phase>("choose");
  const [error, setError] = useState<string | null>(null);
  const [minted, setMinted] = useState<OwnedTicket | null>(null);
  const paying = useRef(false);
  const [ticketIn, setTicketIn] = useState(false);
  const owner = useTicketOwner();
  const start = openingLabel(festival);
  const choosing = phase === "choose";

  function close() {
    if (phase === "processing" || phase === "minting") return;
    onClose();
  }

  async function pay() {
    if (!type || paying.current) return;
    paying.current = true;
    setError(null);
    setPhase("processing");
    await wait(1500);
    setPhase("minting");
    try {
      const response = await fetch("/api/tickets/buy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, typeId: type.id }),
      });
      const body = (await response.json().catch(() => null)) as { error?: unknown; tokenId?: unknown; hash?: unknown } | null;
      const tokenId = Number(body?.tokenId);
      if (!response.ok || !Number.isSafeInteger(tokenId) || tokenId <= 0) {
        throw new Error(typeof body?.error === "string" ? body.error : txErrorMessage());
      }
      const hash = typeof body?.hash === "string" && /^0x[0-9a-fA-F]{64}$/.test(body.hash) ? body.hash : null;
      const ticket: OwnedTicket = {
        tokenId,
        typeId: type.id,
        festivalSlug: festival.slug,
        hash,
      };
      rememberTicket(ticket);
      setMinted(ticket);
      setPhase("success");
    } catch (caught) {
      paying.current = false;
      setPhase("choose");
      setError(caught instanceof Error ? caught.message : txErrorMessage(caught));
    }
  }

  if (phase === "success" && minted && type) {
    return (
      <div className="fixed inset-y-0 left-1/2 z-50 flex w-full max-w-md -translate-x-1/2 flex-col bg-success-screen text-success-ink">
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-7 pb-4">
          <div className="flex items-center gap-3.5 px-1">
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 420, damping: 22 }}
              onAnimationComplete={() => setTicketIn(true)}
              className="flex size-[60px] shrink-0 items-center justify-center rounded-full bg-success-ink text-success-screen"
            >
              <Check className="size-8" strokeWidth={3} aria-hidden />
            </motion.div>
            <div className="min-w-0">
              <p className="text-[28px] leading-[1.1] font-medium tracking-[-0.03em]">Ulaznica je tvoja</p>
              <p className="mt-1 text-base">Plaćeno {price}</p>
            </div>
          </div>
          <motion.div
            className="mt-[18px]"
            initial={{ opacity: 0, y: -24 }}
            animate={ticketIn ? { opacity: 1, y: 0 } : { opacity: 0, y: -24 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <TicketPass ticket={minted} surface="var(--color-success-screen)" compact />
            {minted.hash ? null : (
              <p className="mt-4 text-base">Demo ulaznica je spremljena na ovom telefonu.</p>
            )}
          </motion.div>
        </div>
        <div className="shrink-0 px-4 pt-3 pb-[max(1.375rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => onDone(minted.tokenId)}
            className="flex h-14 w-full touch-manipulation items-center justify-center rounded-full bg-success-ink text-lg font-medium text-success-screen focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-success-ink"
          >
            Gotovo
          </button>
        </div>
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
        className="max-h-[calc(100dvh-24px)] gap-0 overflow-hidden rounded-t-[28px] border-t-0 bg-background p-0 text-base text-foreground"
        style={{ left: "50%", right: "auto", width: "min(100%, 28rem)", translate: "-50% 0" }}
      >
        <div className={cn("flex min-h-[68px] shrink-0 items-center gap-2 py-2 pl-5", choosing ? "pr-2" : "pr-5")}>
          <SheetTitle className="min-w-0 flex-1 text-left text-[22px] leading-[1.1] font-medium tracking-[-0.03em]">
            {choosing ? "Odaberi ulaznicu" : "Trenutak, izdajemo ulaznicu"}
          </SheetTitle>
          {choosing ? (
            <button
              type="button"
              aria-label="Zatvori"
              onClick={close}
              className="flex size-12 shrink-0 touch-manipulation items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
            >
              <XIcon size={22} />
            </button>
          ) : null}
        </div>
        <SheetDescription className="sr-only">{festival.name}</SheetDescription>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          <article
            className={cn("overflow-hidden rounded-[26px]", EDGE)}
            style={{ backgroundColor: PAPER, color: INK }}
          >
            <TicketPhoto image={festival.heroImage} focus={festival.heroFocus} className="m-2 h-[130px]" />
            <div className="px-4 pt-2 pb-3">
              <h2 className="text-[19px] leading-[1.1] font-medium tracking-[-0.03em]">{festival.name}</h2>
              <div className="mt-3 h-px" style={{ backgroundColor: TRACK }} />
              <dl className="mt-3 grid grid-cols-[1.25fr_1fr] gap-x-3 gap-y-3">
                <Detail label="Datum" value={formatDateRange(festival.dateFrom, festival.dateTo)} />
                {start ? <Detail label="Početak" value={start} /> : null}
                <Detail label="Mjesto" value={festival.location} />
                {!choosing && type ? <Detail label="Vrsta" value={type.name} /> : null}
                <Detail label="Vlasnik" value={owner} />
              </dl>
              {choosing ? (
                <div role="radiogroup" aria-label="Vrsta ulaznice" className="mt-3 flex flex-col gap-2">
                  {types.map((item) => {
                    const selected = item.id === type?.id;
                    return (
                      <label
                        key={item.id}
                        className="flex min-h-14 cursor-pointer items-center gap-3 rounded-[18px] border-2 px-3.5 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-inset"
                        style={{ borderColor: selected ? ACCENT : "#dedede", backgroundColor: PAPER }}
                      >
                        <input
                          type="radio"
                          name={`vrsta-${festival.slug}`}
                          value={item.id}
                          checked={selected}
                          onChange={() => setTypeId(item.id)}
                          className="sr-only"
                        />
                        <span
                          aria-hidden
                          className="size-[22px] shrink-0 rounded-full"
                          style={{
                            backgroundColor: PAPER,
                            border: selected ? "7px solid #c2410c" : "2px solid #8a8a8a",
                          }}
                        />
                        <span className="min-w-0 flex-1 text-base font-medium break-words" style={{ color: INK }}>
                          {item.name}
                        </span>
                        <span className="shrink-0 text-base font-medium whitespace-nowrap tabular-nums" style={{ color: INK }}>
                          {formatKM(item.priceKM)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              ) : null}
            </div>
            <Perforation />
            {choosing && type ? (
              <div className="flex flex-col gap-2 px-5 pt-1 pb-4 text-[15px] leading-snug" style={{ color: INK }}>
                <div className="flex items-baseline justify-between gap-3">
                  <span>Naknada</span>
                  <span className="font-medium tabular-nums">{formatKM(0)}</span>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0">Najviša cijena preprodaje</span>
                  <span className="shrink-0 font-medium whitespace-nowrap tabular-nums">{formatKM(type.maxResaleKM)}</span>
                </div>
              </div>
            ) : (
              <IssueSteps phase={phase === "minting" ? "minting" : "processing"} price={price} />
            )}
          </article>

          {choosing ? (
            <div className="mt-3 flex h-14 items-center gap-3 rounded-[20px] border border-border bg-card px-4">
              <CreditCard size={22} aria-hidden />
              <span className="min-w-0 flex-1">Kartica •••• 4242</span>
              <span className="text-sm text-muted-foreground">demo</span>
            </div>
          ) : null}
        </div>

        <div className="shrink-0 border-t border-border bg-background px-4 pt-3 pb-[max(1.375rem,env(safe-area-inset-bottom))]">
          {choosing ? (
            <>
              {error ? (
                <p className="mb-2 text-sm font-medium text-destructive" role="alert">
                  {error}
                </p>
              ) : null}
              <button
                type="button"
                onClick={() => void pay()}
                disabled={!type}
                className="flex h-14 w-full touch-manipulation items-center justify-center gap-2.5 rounded-full bg-primary text-lg font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-60"
              >
                <FfPay size={22} aria-hidden />
                Plati {price}
              </button>
            </>
          ) : (
            <p className="flex h-14 items-center justify-center text-center text-base text-muted-foreground">
              Obično traje nekoliko sekundi.
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function IssueSteps({ phase, price }: { phase: "processing" | "minting"; price: string }) {
  const steps = [
    {
      id: "pay",
      label: phase === "processing" ? "Obrađujem plaćanje…" : "Plaćanje primljeno",
      state: phase === "processing" ? "active" : "done",
      showPrice: true,
    },
    {
      id: "mint",
      label: "Izdajem ulaznicu…",
      state: phase === "minting" ? "active" : "wait",
      showPrice: false,
    },
    { id: "qr", label: "QR kod", state: "wait", showPrice: false },
  ] as const;
  const active = steps.find((step) => step.state === "active")?.label ?? "";

  return (
    <div className="px-5 pt-2 pb-6">
      <p className="sr-only" aria-live="polite">
        {active}
      </p>
      <ul className="flex flex-col gap-4">
        {steps.map((step) => (
          <li key={step.id} className="flex items-center gap-3">
            <StepMark state={step.state} />
            <span className="min-w-0 text-base font-medium" style={{ color: step.state === "wait" ? MUTED : INK }}>
              {step.label}
            </span>
            {step.showPrice ? (
              <span className="ml-auto shrink-0 text-sm whitespace-nowrap tabular-nums" style={{ color: MUTED }}>
                {price}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function StepMark({ state }: { state: "done" | "active" | "wait" }) {
  if (state === "done") {
    return (
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-success-ink text-success-screen">
        <Check className="size-4" strokeWidth={3} aria-hidden />
      </span>
    );
  }
  if (state === "active") {
    return (
      <svg
        viewBox="0 0 28 28"
        className="size-7 shrink-0 animate-spin motion-reduce:animate-none"
        role="img"
        aria-label="U tijeku"
      >
        <circle cx="14" cy="14" r="11.5" fill="none" stroke={TRACK} strokeWidth="4" />
        <path d="M14 2.5A11.5 11.5 0 0 1 25.5 14" fill="none" stroke={ACCENT} strokeWidth="4" />
      </svg>
    );
  }
  return <span aria-hidden className="size-7 shrink-0 rounded-full border-2 border-[#bdbdbd]" />;
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
