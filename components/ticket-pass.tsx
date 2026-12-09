"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { QRCodeSVG } from "qrcode.react";
import { BasescanLink } from "@/components/basescan-link";
import { useWallet } from "@/components/wallet-provider";
import { basescanTxUrl } from "@/lib/contracts";
import { readProfile, serverProfile, shortAddress, subscribeProfiles } from "@/lib/profile";
import { QR_TTL_SECONDS, describeTicket, ticketQrValue, type OwnedTicket } from "@/lib/tickets";
import { cn } from "@/lib/utils";

// Countdown ring next to the QR: 52 px box, 5 px stroke.
const RING_SIZE = 52;
const RING_STROKE = 5;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRC = 2 * Math.PI * RING_RADIUS;

function useRotatingStamp() {
  const [stamp, setStamp] = useState(() => Math.floor(Date.now() / 1000));
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      const sec = Math.floor(now / 1000);
      setNowMs(now);
      setStamp((prev) => {
        if (sec < prev || sec - prev >= QR_TTL_SECONDS) return sec;
        return prev;
      });
    };
    tick();
    const id = window.setInterval(tick, 200);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  const ageMs = Math.min(QR_TTL_SECONDS * 1000, Math.max(0, nowMs - stamp * 1000));
  const remainingMs = QR_TTL_SECONDS * 1000 - ageMs;
  return {
    stamp,
    secondsLeft: Math.max(1, Math.ceil(remainingMs / 1000)),
    progress: remainingMs / (QR_TTL_SECONDS * 1000),
  };
}

/** The ticket is paper: white with ink text in both themes, so it uses fixed colours, not theme tokens. */
const PAPER = "#ffffff";
const INK = "#0a0a0a";
const MUTED = "#595959";
const TRACK = "#e6e6e6";
const ACCENT = "#c2410c";
const URGENT = "#b42318";
const EDGE = "border border-[#dedede] dark:border-0";

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] leading-snug" style={{ color: MUTED }}>
        {label}
      </dt>
      <dd className="text-[15px] leading-snug font-medium break-words" style={{ color: INK }}>
        {value}
      </dd>
    </div>
  );
}

export function TicketPass({ ticket, fresh = false }: { ticket: OwnedTicket; fresh?: boolean }) {
  const details = describeTicket(ticket);
  const wallet = useWallet();
  const profile = useSyncExternalStore(
    subscribeProfiles,
    () => readProfile(wallet.address),
    serverProfile,
  );
  const { stamp, secondsLeft, progress } = useRotatingStamp();
  const value = ticketQrValue(ticket.tokenId, stamp);
  const urgent = secondsLeft <= 5;

  const owner =
    profile?.name ||
    (wallet.status !== "account" || !wallet.address ? "Demo korisnik" : shortAddress(wallet.address));

  return (
    <article
      id={`ticket-${ticket.tokenId}`}
      className={cn(
        "relative scroll-mt-6 overflow-hidden rounded-[26px]",
        EDGE,
        fresh && "ring-2 ring-primary",
      )}
      style={{ backgroundColor: PAPER, color: INK }}
    >
      {/* Photo, inset 8 px. No text on it. */}
      <div
        aria-hidden
        className="m-2 h-[150px] rounded-[18px] bg-cover"
        style={{
          backgroundColor: "#1f3a5f",
          backgroundImage: details ? `url(${details.heroImage})` : undefined,
          backgroundPosition: details?.heroFocus ?? "50% 50%",
        }}
      />

      <div className="px-4 pt-2 pb-4">
        <h3 className="text-[19px] leading-[1.1] font-medium tracking-[-0.03em]">{details?.festivalName ?? "Festival"}</h3>
        <div className="mt-3 h-px" style={{ backgroundColor: TRACK }} />
        <dl className="mt-3 grid grid-cols-[1.25fr_1fr] gap-x-3 gap-y-3">
          <Detail label="Datum" value={details?.dateLabel ?? "Datum festivala"} />
          {details?.startLabel ? <Detail label="Početak" value={details.startLabel} /> : <div />}
          <Detail label="Mjesto" value={details?.location ?? "Festival"} />
          <Detail label="Vrsta" value={details?.typeName ?? "Ulaznica"} />
          <Detail label="Vlasnik" value={owner} />
          <Detail label="Ulaznica" value={`#${ticket.tokenId}`} />
        </dl>
      </div>

      {/* Perforation: dashed line and two page-coloured circles that the article clips to half circles. */}
      <div aria-hidden className="relative h-6">
        <div className="absolute inset-x-4 top-1/2 border-t-2 border-dashed border-[#bdbdbd]" />
        <div className={cn("absolute top-0 -left-[13px] size-6 rounded-full", EDGE)} style={{ backgroundColor: "var(--background)" }} />
        <div className={cn("absolute top-0 -right-[13px] size-6 rounded-full", EDGE)} style={{ backgroundColor: "var(--background)" }} />
      </div>

      {/* Stub: the live QR and the countdown that proves the screen is not a screenshot. */}
      <div className="flex items-center gap-4 px-4 pt-3 pb-5">
        <div className="shrink-0">
          <QRCodeSVG
            value={value}
            size={148}
            level="M"
            marginSize={2}
            bgColor={PAPER}
            fgColor={INK}
            title="Ulaznica"
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
          <div className="relative size-[52px]">
            <svg viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`} className="absolute inset-0 size-full -rotate-90" aria-hidden>
              <circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS}
                fill="none"
                stroke={TRACK}
                strokeWidth={RING_STROKE}
              />
              <circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS}
                fill="none"
                stroke={urgent ? URGENT : ACCENT}
                strokeWidth={RING_STROKE}
                strokeLinecap="round"
                strokeDasharray={RING_CIRC}
                strokeDashoffset={RING_CIRC * (1 - progress)}
                style={{ transition: progress > 0.98 ? "none" : "stroke-dashoffset 200ms linear" }}
              />
            </svg>
            <span
              className="absolute inset-0 flex items-center justify-center text-[17px] font-medium tabular-nums"
              style={{ color: urgent ? URGENT : INK }}
            >
              {secondsLeft}
            </span>
          </div>
          <p className="text-[15px] leading-snug font-medium tabular-nums" style={{ color: INK }}>
            Novi kod za {secondsLeft} s
          </p>
          <p className="text-[13px] leading-snug" style={{ color: MUTED }}>
            Pokaži na ulazu
          </p>
          {ticket.hash ? (
            <BasescanLink
              href={basescanTxUrl(ticket.hash)}
              className="min-h-12 rounded-lg text-[15px] text-[#c2410c] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
            >
              Provjeri
            </BasescanLink>
          ) : null}
        </div>
      </div>
    </article>
  );
}
