"use client";

import { useEffect, useRef, type RefObject } from "react";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import { Heart, type AppIcon } from "@/components/icons";
import { StallHut } from "@/components/stall-hut";
import { cn } from "@/lib/utils";

export type MapCard =
  | {
      key: string;
      type: "stall";
      number: number;
      name: string;
      kind: string;
      icon: AppIcon | null;
      offer: string;
      price: string;
      image?: string;
      saved: boolean;
      onOpen: () => void;
      onToggleSaved: () => void;
    }
  | { key: string; type: "place"; name: string; icon: AppIcon; line: string; href: string };

const CARD = "relative w-[var(--card-w)] shrink-0 snap-center rounded-[26px] bg-card shadow-[0_6px_22px_rgb(10_10_10/0.18)]";
const FOCUS = "focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring";

/**
 * Swipeable cards under the map. The centred card is the selected one, in both directions:
 * a swipe reports the new card, and a new `selected` scrolls its card to the centre.
 */
export function StallCarousel({
  cards,
  selected,
  onSelect,
  trackRef,
}: {
  cards: MapCard[];
  selected: string;
  onSelect: (key: string) => void;
  trackRef: RefObject<HTMLDivElement | null>;
}) {
  const reducedMotion = useReducedMotion();
  // The card we are scrolling to ourselves. Cards passed on the way must not be reported as picked.
  const target = useRef<string | null>(null);
  const targetTimer = useRef<number | null>(null);
  const shownList = useRef("");
  const list = cards.map((card) => card.key).join();

  function releaseTarget() {
    target.current = null;
    if (targetTimer.current != null) window.clearTimeout(targetTimer.current);
    targetTimer.current = null;
  }

  function offsetOf(element: HTMLElement, track: HTMLElement) {
    return element.offsetLeft + element.offsetWidth / 2 - track.clientWidth / 2;
  }

  useEffect(() => {
    const track = trackRef.current;
    const card = track?.querySelector<HTMLElement>(`[data-card="${selected}"]`);
    if (!track || !card) return;
    const sameList = shownList.current === list;
    shownList.current = list;
    const left = offsetOf(card, track);
    // The visitor is already swiping to this card, so the browser's own snapping finishes the move.
    if (sameList && Math.abs(track.scrollLeft - left) < card.offsetWidth * 0.6) return;
    target.current = selected;
    if (targetTimer.current != null) window.clearTimeout(targetTimer.current);
    targetTimer.current = window.setTimeout(releaseTarget, 900);
    track.scrollTo({ left, behavior: sameList && !reducedMotion ? "smooth" : "auto" });
  }, [selected, list, reducedMotion, trackRef]);

  useEffect(() => releaseTarget, []);

  function onScroll() {
    const track = trackRef.current;
    if (!track) return;
    let nearest: string | null = null;
    let distance = Infinity;
    for (const card of track.querySelectorAll<HTMLElement>("[data-card]")) {
      const gap = Math.abs(track.scrollLeft - offsetOf(card, track));
      if (gap < distance) {
        distance = gap;
        nearest = card.dataset.card ?? null;
      }
    }
    if (target.current) {
      if (nearest === target.current && distance < 2) releaseTarget();
      return;
    }
    if (nearest && nearest !== selected) onSelect(nearest);
  }

  return (
    <div
      ref={trackRef}
      role="group"
      aria-label="Kućice na karti"
      onScroll={onScroll}
      onPointerDown={releaseTarget}
      onWheel={releaseTarget}
      className="absolute inset-x-0 z-10 flex snap-x snap-mandatory items-end gap-3 overflow-x-auto overscroll-x-contain pt-4 pb-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={
        {
          "--card-w": "min(min(100vw, 28rem) - 7rem, 19rem)",
          // Full height from 844 px up, shorter in a browser window, so the huts stay visible above the cards.
          "--photo-h": "clamp(84px, 30dvh - 113px, 140px)",
          paddingInline: "calc((min(100vw, 28rem) - var(--card-w)) / 2)",
          // 10 px above the space of the bottom bar. The padding below only leaves room for the shadow.
          bottom: "calc(var(--nav-space) - 30px)",
        } as React.CSSProperties
      }
    >
      {cards.map((card) =>
        card.type === "stall" ? (
          <article key={card.key} data-card={card.key} className={cn(CARD, "p-2.5 pb-3.5")}>
            <button
              type="button"
              aria-label={`Otvori ${card.name}`}
              onClick={() => (card.key === selected ? card.onOpen() : onSelect(card.key))}
              className={cn("absolute inset-0 z-10 touch-manipulation rounded-[26px]", FOCUS)}
            />
            <div className="relative h-[var(--photo-h)] overflow-hidden rounded-[18px] bg-map-tile">
              {card.image ? (
                <img src={card.image} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
              ) : (
                <StallHut icon={card.icon} />
              )}
              <span className="absolute top-2.5 left-2.5 flex size-7 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
                {card.number}
              </span>
              <span className="absolute bottom-2.5 left-2.5 flex h-[30px] items-center rounded-full bg-card px-3 text-sm font-medium tabular-nums">
                {card.price}
              </span>
              <span aria-hidden className="absolute right-2.5 bottom-2.5 flex size-[34px] items-center justify-center rounded-full bg-card">
                <Heart size={18} strokeWidth={2.4} className={card.saved ? "fill-primary text-primary" : "text-foreground"} />
              </span>
            </div>
            <div className="flex flex-col gap-[5px] px-1.5 pt-3">
              <h2 className="truncate text-[17px] leading-[21px] font-medium tracking-tight">{card.name}</h2>
              <p className="flex items-center gap-1.5 text-sm leading-[18px] text-primary">
                {card.icon ? <card.icon size={16} aria-hidden /> : null}
                {card.kind}
              </p>
              <p className="truncate text-sm leading-[18px] text-muted-foreground">{card.offer}</p>
            </div>
            {/* The round heart is part of the picture, this is its 48 px touch area above the card button. */}
            <button
              type="button"
              aria-pressed={card.saved}
              aria-label={card.saved ? `Ukloni ${card.name} iz spremljenih` : `Spremi ${card.name}`}
              onClick={card.onToggleSaved}
              className={cn("absolute right-[13px] z-20 size-12 touch-manipulation rounded-full", FOCUS)}
              style={{ top: "calc(var(--photo-h) - 41px)" }}
            />
          </article>
        ) : (
          <article key={card.key} data-card={card.key} className={cn(CARD, "flex items-center gap-3 p-2.5")}>
            <span className="flex size-[60px] shrink-0 items-center justify-center rounded-[18px] bg-map-facility text-map-facility-foreground">
              <card.icon size={26} aria-hidden />
            </span>
            <div className="flex min-w-0 flex-col gap-[3px]">
              <h2 className="truncate text-[17px] leading-[21px] font-medium tracking-tight">{card.name}</h2>
              <p className="truncate text-sm leading-[18px] text-primary">{card.line}</p>
            </div>
            {card.href.startsWith("/") ? (
              <Link href={card.href} aria-label={`${card.name}, ${card.line}`} className={cn("absolute inset-0 rounded-[26px]", FOCUS)} />
            ) : (
              <a
                href={card.href}
                target="_blank"
                rel="noreferrer"
                aria-label={`${card.name}, ${card.line}`}
                className={cn("absolute inset-0 rounded-[26px]", FOCUS)}
              />
            )}
          </article>
        ),
      )}
    </div>
  );
}
