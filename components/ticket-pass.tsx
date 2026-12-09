"use client";

import { useEffect, useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { BasescanLink } from "@/components/basescan-link";
import { Pattern } from "@/components/pattern";
import { basescanTxUrl } from "@/lib/contracts";
import { QR_TTL_SECONDS, describeTicket, ticketQrValue, type OwnedTicket } from "@/lib/tickets";
import { cn } from "@/lib/utils";

const RING_SIZE = 220;
const RING_STROKE = 10;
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

/** A moving highlight makes a photo of the pass look frozen next to the live screen. */
function LiveShimmer() {
  return (
    <MotionConfig reducedMotion="never">
      <motion.div
        aria-hidden
        className="pointer-events-none absolute top-0 h-full w-1/2 bg-gradient-to-r from-transparent via-white/70 to-transparent"
        initial={{ left: "-45%" }}
        animate={{ left: "120%" }}
        transition={{ duration: 2.2, ease: "linear", repeat: Infinity, repeatDelay: 0.45 }}
      />
    </MotionConfig>
  );
}

export function TicketPass({ ticket, fresh = false }: { ticket: OwnedTicket; fresh?: boolean }) {
  const details = describeTicket(ticket);
  const { stamp, secondsLeft, progress } = useRotatingStamp();
  const value = ticketQrValue(ticket.tokenId, stamp);
  const urgent = secondsLeft <= 5;

  return (
    <article
      id={`ticket-${ticket.tokenId}`}
      className={cn(
        "scroll-mt-6 overflow-hidden rounded-3xl bg-card text-card-foreground ring-1 ring-foreground/10",
        fresh && "ring-2 ring-primary",
      )}
    >
      {/* Navy header with the Ulaznice pattern. Same navy in both themes, so the text is fixed light. */}
      <div className="relative overflow-hidden bg-[#1F3A5F] px-5 py-4 text-[#fff7f2]">
        <Pattern name="ulaznice" on="navy" />
        <LiveShimmer />
        <img src="/brand/symbol-blush.svg" alt="" className="absolute top-4 right-4 z-10 h-[28px] w-auto" />
        <div className="relative pr-10">
          <p className="text-sm font-medium">Ulaznica #{ticket.tokenId}</p>
          <h3 className="mt-1 text-xl font-medium tracking-tight">{details?.festivalName ?? "Festival"}</h3>
          <p className="mt-1 text-sm text-[#fff7f2]/85">{details?.dateLabel ?? "Datum festivala"}</p>
        </div>
      </div>
      <div className="flex flex-col items-center gap-3 px-4 py-5">
        <p className="text-lg font-medium">{details?.typeName ?? "Ulaznica"}</p>
        <div className="relative size-[220px]">
          <svg viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`} className="absolute inset-0 size-full -rotate-90" aria-hidden>
            <circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth={RING_STROKE}
              className="text-foreground/15"
            />
            <circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth={RING_STROKE}
              strokeLinecap="round"
              strokeDasharray={RING_CIRC}
              strokeDashoffset={RING_CIRC * (1 - progress)}
              className={urgent ? "text-destructive" : "text-primary"}
              style={{ transition: progress > 0.98 ? "none" : "stroke-dashoffset 200ms linear" }}
            />
          </svg>
          <div className="absolute inset-5 flex items-center justify-center rounded-xl bg-white">
            <QRCodeSVG
              value={value}
              size={156}
              level="M"
              marginSize={4}
              bgColor="#ffffff"
              fgColor="#1c1410"
              title="Ulaznica"
            />
          </div>
        </div>
        <p className="text-3xl font-medium tabular-nums tracking-tight">
          {secondsLeft}
          <span className="ml-1 text-base font-medium text-muted-foreground">s</span>
        </p>
        <p className="text-center text-sm text-muted-foreground">QR se mijenja svakih 30 s</p>
        {ticket.hash ? (
          <BasescanLink href={basescanTxUrl(ticket.hash)} className="text-base text-primary">
            Izdano na Basescanu
          </BasescanLink>
        ) : null}
      </div>
    </article>
  );
}
