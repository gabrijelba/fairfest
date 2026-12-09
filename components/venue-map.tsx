"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";
import { Heart, Info, List, Map as MapIcon, Minus, Music, Navigation, Plus } from "@/components/icons";
import type { Vendor } from "@/data/types";
import { formatKM } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";

const VIEW_W = 360;
const VIEW_H = 520;
const ACCENT = "var(--primary)";
const PAPER = "var(--map-paper)";
const FESTIVAL = "var(--map-festival)";
const FACILITY = "var(--map-facility)";
const PARK = "var(--map-park)";
const PARK_DEEP = "var(--map-park-deep)";
const PARK_SHADE = "var(--map-park-shade)";
const PATH = "var(--map-path)";
const LABEL = "var(--chart-2)";
const ON_MARKER = "var(--primary-foreground)";
const INK = "var(--foreground)";
const STAR = "var(--map-star)";
const TRUNK = "var(--map-trunk)";
const LEAF = "var(--map-leaf)";
const LEAF_LIGHT = "var(--map-leaf-light)";
const FONT = "var(--font-sans)";

/** Burgers and pizza are the family-friendly picks on this demo map. */
const KIDS_STALLS = new Set([1, 2]);

const categoryLabel = {
  food: "Hrana",
  drink: "Piće",
  merch: "Suveniri",
} as const;

const filters = [
  { id: "all", label: "Sve" },
  { id: "food", label: "Hrana" },
  { id: "drink", label: "Piće" },
  { id: "kids", label: "Za djecu" },
  { id: "useful", label: "Korisno" },
] as const;

type MapFilter = (typeof filters)[number]["id"];

const facilities = [
  { id: "bina", label: "Bina", x: 180, y: 30, icon: "music" },
  { id: "ulaz", label: "Ulaz / Izlaz", x: 168, y: 458, icon: "door" },
  { id: "wc", label: "WC", x: 322, y: 214, icon: "wc" },
  { id: "aid", label: "Prva pomoć", x: 28, y: 118, icon: "aid" },
  { id: "info", label: "Info", x: 34, y: 300, icon: "info" },
  { id: "parking", label: "Parking", x: 322, y: 390, icon: "parking" },
] as const;

type Facility = (typeof facilities)[number];

function favoritesKey(slug: string) {
  return `fairfest-favorites:${slug}`;
}

function readFavorites(slug: string) {
  try {
    const parsed = JSON.parse(localStorage.getItem(favoritesKey(slug)) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is number => typeof id === "number");
  } catch {
    return [];
  }
}

function fold(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function stallMatches(vendor: Vendor, filter: MapFilter) {
  if (filter === "useful") return false;
  if (filter === "all") return true;
  if (filter === "food") return vendor.category === "food";
  if (filter === "drink") return vendor.category === "drink";
  return KIDS_STALLS.has(vendor.id);
}

function markerPoint(vendor: Vendor) {
  return {
    x: vendor.mapPos.x + vendor.mapPos.w / 2,
    y: vendor.mapPos.y + vendor.mapPos.h / 2,
  };
}

function mapsSearch(query: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function mapsDirections(query: string) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
}

export function VenueMap({
  slug,
  vendors,
  place,
  initialStallId,
}: {
  slug: string;
  vendors: Vendor[];
  place: string;
  initialStallId: number | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const stallQuery = searchParams.get("stall");
  const [openId, setOpenId] = useState<number | null>(initialStallId);
  const [filter, setFilter] = useState<MapFilter>("all");
  const [view, setView] = useState<"map" | "list">("map");
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState<number[]>([]);

  useEffect(() => {
    setFavorites(readFavorites(slug));
  }, [slug]);

  useEffect(() => {
    const id = Number(stallQuery);
    setOpenId(vendors.some((vendor) => vendor.id === id) ? id : null);
  }, [stallQuery, vendors]);

  const stall = vendors.find((vendor) => vendor.id === openId) ?? null;
  const showFacilities = filter === "all" || filter === "useful";

  function writeStall(id: number | null) {
    const next = new URLSearchParams(searchParams.toString());
    if (id == null) next.delete("stall");
    else next.set("stall", String(id));
    const q = next.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  }

  function selectStall(id: number) {
    setOpenId(id);
    writeStall(id);
  }

  function toggleFavorite(id: number) {
    setFavorites((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      localStorage.setItem(favoritesKey(slug), JSON.stringify(next));
      return next;
    });
  }

  const folded = fold(query.trim());
  const listedStalls = vendors.filter((vendor) => {
    if (!stallMatches(vendor, filter)) return false;
    if (!folded) return true;
    if (/^\d+$/.test(query.trim()) && String(vendor.id).startsWith(query.trim())) return true;
    return fold(vendor.name).includes(folded);
  });
  const listedFacilities = facilities.filter((facility) => fold(facility.label).includes(folded));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-1 px-3 pt-1">
        {filters.map((item) => {
          const selected = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setFilter(item.id)}
              className={cn(
                "h-10 rounded-full px-2.5 text-sm font-semibold touch-manipulation focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring",
                selected ? "bg-primary text-primary-foreground" : "bg-card text-foreground",
              )}
            >
              {item.label}
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={view === "list"}
          onClick={() => setView((current) => (current === "map" ? "list" : "map"))}
          className="flex h-10 items-center gap-1 rounded-full bg-card px-2.5 text-sm font-semibold touch-manipulation focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          {view === "map" ? <List className="size-4" aria-hidden /> : <MapIcon className="size-4" aria-hidden />}
          {view === "map" ? "Popis" : "Karta"}
        </button>
      </div>

      {view === "map" ? (
        <div className="relative min-h-0 flex-1">
          <TransformWrapper
            minScale={0.45}
            maxScale={2.8}
            limitToBounds
            centerOnInit={false}
            fitOnInit
            doubleClick={{ disabled: true }}
            wheel={{ step: 0.08 }}
          >
            {({ zoomIn, zoomOut }) => (
              <>
                <TransformComponent
                  wrapperStyle={{ position: "absolute", top: 0, right: 0, left: 0, bottom: "4.75rem", width: "100%" }}
                  contentStyle={{ width: "100%" }}
                >
                  <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="block w-full" role="group" aria-label="Karta terena">
                    <Plan slug={slug} />
                    {showFacilities
                      ? facilities.map((facility) => <FacilityMarker key={facility.id} facility={facility} />)
                      : null}
                    {vendors.map((vendor) => {
                      const visible = stallMatches(vendor, filter) || vendor.id === openId;
                      if (!visible) return null;
                      const point = markerPoint(vendor);
                      return (
                        <StallMarker
                          key={vendor.id}
                          vendor={vendor}
                          x={point.x}
                          y={point.y}
                          selected={vendor.id === openId}
                          onSelect={() => selectStall(vendor.id)}
                        />
                      );
                    })}
                  </svg>
                </TransformComponent>
                <div className="absolute right-3 bottom-3 z-10 flex flex-col gap-2">
                  <ZoomButton label="Uvećaj" onClick={() => zoomIn(0.4, 180)}>
                    <Plus className="size-5" />
                  </ZoomButton>
                  <ZoomButton label="Umanji" onClick={() => zoomOut(0.4, 180)}>
                    <Minus className="size-5" />
                  </ZoomButton>
                </div>
              </>
            )}
          </TransformWrapper>
          <a
            href={mapsSearch(`Parking Pecara, ${place}`)}
            target="_blank"
            rel="noreferrer"
            className="absolute bottom-3 left-3 z-10 max-w-[15rem] rounded-2xl bg-card px-3 py-2 shadow-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
          >
            <span className="block text-sm font-semibold leading-snug">Parking Pecara · izvan plana · Google Maps</span>
          </a>
        </div>
      ) : (
        <StallList
          query={query}
          onQuery={setQuery}
          stalls={listedStalls}
          facilities={listedFacilities}
          showFacilities={filter === "useful"}
          favorites={favorites}
          onSelect={selectStall}
          onToggleFavorite={toggleFavorite}
        />
      )}

      <StallSheet
        stall={stall}
        place={place}
        favorite={stall ? favorites.includes(stall.id) : false}
        onOpenChange={(open) => {
          if (!open) {
            setOpenId(null);
            writeStall(null);
          }
        }}
        onToggleFavorite={() => stall && toggleFavorite(stall.id)}
      />
    </div>
  );
}

function ZoomButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-12 items-center justify-center rounded-full bg-card text-foreground shadow-md touch-manipulation focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
    >
      {children}
    </button>
  );
}

function Plan({ slug }: { slug: string }) {
  const label = slug === "siroki-food-fest" ? "ŠIROKI FOOD FEST" : null;
  return (
    <g aria-hidden>
      <rect width={VIEW_W} height={VIEW_H} fill={PAPER} />
      <ellipse cx="28" cy="96" rx="70" ry="48" fill={PARK} />
      <ellipse cx="8" cy="210" rx="46" ry="62" fill={PARK_DEEP} />
      <ellipse cx="348" cy="130" rx="52" ry="70" fill={PARK_DEEP} />
      <ellipse cx="352" cy="280" rx="48" ry="64" fill={PARK} />
      <ellipse cx="36" cy="450" rx="78" ry="42" fill={PARK_DEEP} />
      <ellipse cx="300" cy="478" rx="72" ry="40" fill={PARK_SHADE} />
      <ellipse cx="180" cy="36" rx="78" ry="26" fill={PARK} />

      <Tree x={18} y={72} />
      <Tree x={58} y={86} />
      <Tree x={10} y={214} scale={0.85} />
      <Tree x={346} y={118} />
      <Tree x={334} y={248} scale={0.8} />
      <Tree x={16} y={430} />
      <Tree x={52} y={468} scale={0.75} />
      <Tree x={292} y={496} scale={0.7} />
      <Tree x={338} y={430} />

      <rect x="40" y="58" width="280" height="400" rx="46" fill={FESTIVAL} />
      <path
        d="M200 508 C230 460 248 430 236 390 C224 350 250 330 236 292"
        fill="none"
        stroke={PATH}
        strokeWidth="16"
        strokeLinecap="round"
      />
      <path
        d="M78 232 H246"
        fill="none"
        stroke={PATH}
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d="M168 228 C190 180 176 140 180 96"
        fill="none"
        stroke={PATH}
        strokeWidth="16"
        strokeLinecap="round"
      />
      {label ? (
        <>
          <rect x="52" y="252" width="230" height="30" rx="8" fill={FESTIVAL} />
          <text
            x="62"
            y="272"
            fill={LABEL}
            fontSize="15"
            fontWeight="700"
            textLength="210"
            lengthAdjust="spacing"
            style={{ fontFamily: FONT }}
          >
            {label}
          </text>
        </>
      ) : null}
    </g>
  );
}

function Tree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x="-1.4" y="1" width="2.8" height="7" rx="1" fill={TRUNK} />
      <circle cy="-2" r="8" fill={LEAF} />
      <circle cx="-3.2" cy="-3" r="4.2" fill={LEAF_LIGHT} />
    </g>
  );
}

function StallMarker({
  vendor,
  x,
  y,
  selected,
  onSelect,
}: {
  vendor: Vendor;
  x: number;
  y: number;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <motion.g
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={
        vendor.sponsored
          ? `${vendor.name}, broj ${vendor.id}, sponzor`
          : `${vendor.name}, broj ${vendor.id}`
      }
      className="cursor-pointer outline-none"
      style={{ transformBox: "fill-box", transformOrigin: "center" }}
      animate={{ scale: selected ? 1.18 : 1 }}
      whileTap={{ scale: selected ? 1.08 : 0.94 }}
      transition={{ type: "spring", stiffness: 460, damping: 28 }}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      }}
    >
      <g transform={`translate(${x} ${y})`}>
        <ellipse cx="0" cy="16" rx="10" ry="3" fill={INK} opacity="0.12" />
        <rect x="-22" y="-22" width="44" height="44" fill="transparent" />
        {selected ? (
          <rect x="-21" y="-21" width="42" height="42" rx="14" fill="none" stroke={ACCENT} strokeWidth="2.5" />
        ) : null}
        <rect x="-15" y="-15" width="30" height="30" rx="9" fill={ACCENT} />
        <text
          textAnchor="middle"
          dominantBaseline="central"
          fill={ON_MARKER}
          fontSize="14"
          fontWeight="700"
          style={{ fontFamily: FONT }}
        >
          {vendor.id}
        </text>
        {vendor.sponsored ? (
          <>
            <circle cx="13" cy="-15" r="6.4" fill={PAPER} />
            <path
              transform="translate(13 -15)"
              d="M0 -5.2 L1.45 -1.7 L5.2 -1.45 L2.2 1.15 L3.2 4.9 L0 2.9 L-3.2 4.9 L-2.2 1.15 L-5.2 -1.45 L-1.45 -1.7 Z"
              fill={STAR}
              stroke={LABEL}
              strokeWidth="0.6"
              strokeLinejoin="round"
            />
          </>
        ) : null}
      </g>
    </motion.g>
  );
}

function FacilityMarker({ facility }: { facility: Facility }) {
  return (
    <g transform={`translate(${facility.x} ${facility.y})`} role="img" aria-label={facility.label}>
      <rect x="-14" y="-14" width="28" height="28" rx="8" fill={FACILITY} />
      <FacilityIcon icon={facility.icon} />
      {facility.icon === "wc" ? null : (
        <text
          y="28"
          textAnchor="middle"
          fill={FACILITY}
          fontSize={facility.label.length > 8 ? 7.5 : 8.5}
          fontWeight="700"
          style={{ fontFamily: FONT }}
        >
          {facility.label}
        </text>
      )}
    </g>
  );
}

function FacilityIcon({ icon }: { icon: Facility["icon"] }) {
  if (icon === "music") {
    return (
      <g fill="none" stroke={ON_MARKER} strokeWidth="1.5" strokeLinecap="round">
        <path d="M-1 5 V-4.2 L5.5 -5.6 V3.6" />
        <circle cx="-3" cy="5" r="2" fill={ON_MARKER} stroke="none" />
        <circle cx="3.5" cy="3.6" r="2" fill={ON_MARKER} stroke="none" />
      </g>
    );
  }
  if (icon === "door") {
    return (
      <path
        d="M-5 0 H3.2 M0.6 -3.2 L4.6 0 L0.6 3.2"
        fill="none"
        stroke={ON_MARKER}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  }
  if (icon === "aid") {
    return (
      <path d="M0 -5.2 V5.2 M-5.2 0 H5.2" stroke={ON_MARKER} strokeWidth="2" strokeLinecap="round" />
    );
  }
  const glyph = icon === "wc" ? "WC" : icon === "info" ? "i" : "P";
  return (
    <text
      textAnchor="middle"
      dominantBaseline="central"
      fill={ON_MARKER}
      fontSize={icon === "wc" ? 9 : 13}
      fontWeight="700"
      style={{ fontFamily: FONT }}
    >
      {glyph}
    </text>
  );
}

function StallList({
  query,
  onQuery,
  stalls,
  facilities: facilityRows,
  showFacilities,
  favorites,
  onSelect,
  onToggleFavorite,
}: {
  query: string;
  onQuery: (value: string) => void;
  stalls: Vendor[];
  facilities: Facility[];
  showFacilities: boolean;
  favorites: number[];
  onSelect: (id: number) => void;
  onToggleFavorite: (id: number) => void;
}) {
  const empty = showFacilities ? facilityRows.length === 0 : stalls.length === 0;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 px-3 pt-2">
      <Input
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        placeholder="Ime ili broj"
        aria-label="Traži štand po imenu ili broju"
        className="h-12 rounded-2xl bg-card px-4 text-base"
      />
      <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pb-4">
        {empty ? <li className="px-1 py-6 text-base text-muted-foreground">Nema rezultata.</li> : null}
        {showFacilities
          ? facilityRows.map((facility) => (
              <li key={facility.id} className="flex items-center gap-3 rounded-2xl bg-card p-3">
                <span className="flex size-12 items-center justify-center rounded-xl bg-map-facility text-sm font-bold text-primary-foreground">
                  <FacilityListIcon icon={facility.icon} />
                </span>
                <span className="text-base font-semibold">{facility.label}</span>
              </li>
            ))
          : stalls.map((vendor) => {
              const saved = favorites.includes(vendor.id);
              return (
                <li key={vendor.id} className="flex items-center gap-2 rounded-2xl bg-card p-2">
                  <button
                    type="button"
                    onClick={() => onSelect(vendor.id)}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1 text-left touch-manipulation focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
                  >
                    <span className="relative flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-lg font-bold text-primary-foreground">
                      {vendor.id}
                      {vendor.sponsored ? (
                        <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-map-star text-[10px] text-chart-2">
                          ★
                        </span>
                      ) : null}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm text-muted-foreground">{categoryLabel[vendor.category]}</span>
                      <span className="block truncate text-base font-semibold">{vendor.name}</span>
                    </span>
                  </button>
                  <HeartButton
                    saved={saved}
                    label={saved ? `Ukloni ${vendor.name} iz spremljenih` : `Spremi ${vendor.name}`}
                    onClick={() => onToggleFavorite(vendor.id)}
                  />
                </li>
              );
            })}
      </ul>
    </div>
  );
}

function FacilityListIcon({ icon }: { icon: Facility["icon"] }) {
  if (icon === "music") return <Music className="size-5" aria-hidden />;
  if (icon === "info") return <Info className="size-5" aria-hidden />;
  if (icon === "aid") return <Plus className="size-5" aria-hidden />;
  if (icon === "door") return <span aria-hidden>↪</span>;
  return <span aria-hidden>{icon === "wc" ? "WC" : "P"}</span>;
}

function HeartButton({ saved, label, onClick }: { saved: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={label}
      onClick={onClick}
      className="flex size-12 shrink-0 items-center justify-center rounded-full touch-manipulation focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
    >
      <Heart className={cn("size-6", saved ? "fill-primary text-primary" : "text-muted-foreground")} />
    </button>
  );
}

function StallSheet({
  stall,
  place,
  favorite,
  onOpenChange,
  onToggleFavorite,
}: {
  stall: Vendor | null;
  place: string;
  favorite: boolean;
  onOpenChange: (open: boolean) => void;
  onToggleFavorite: () => void;
}) {
  return (
    <Sheet open={stall !== null} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="max-h-[min(85dvh,36rem)] overflow-y-auto rounded-t-3xl pb-[max(1rem,env(safe-area-inset-bottom))]"
        style={{ left: "50%", right: "auto", width: "min(100%, 28rem)", translate: "-50% 0" }}
      >
        {stall ? (
          <>
            <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-border" />
            <SheetHeader className="px-5 pt-2">
              <div className="flex items-start gap-3">
                <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-primary text-2xl font-bold text-primary-foreground">
                  {stall.id}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <SheetTitle className="text-2xl font-semibold tracking-tight">{stall.name}</SheetTitle>
                    {stall.sponsored ? (
                      <span className="rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">
                        Sponzor
                      </span>
                    ) : null}
                  </div>
                  <SheetDescription className="text-base">{categoryLabel[stall.category]}</SheetDescription>
                </div>
                <HeartButton
                  saved={favorite}
                  label={favorite ? "Ukloni iz spremljenih" : "Spremi"}
                  onClick={onToggleFavorite}
                />
              </div>
            </SheetHeader>
            <ul className="mx-5 flex flex-col">
              {stall.menu.map((item) => (
                <li
                  key={item.name}
                  className="flex items-center justify-between gap-3 border-b border-border py-3 text-base"
                >
                  <span>{item.name}</span>
                  <span className="shrink-0 font-semibold tabular-nums">{formatKM(item.priceKM)}</span>
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-2 px-5 pt-3">
              <Link
                href={`/wallet?vendor=${stall.id}`}
                className="flex h-14 touch-manipulation items-center justify-center rounded-2xl bg-primary text-lg font-semibold text-primary-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
              >
                Plati ovdje
              </Link>
              <a
                href={mapsDirections(`${stall.name}, ${place}`)}
                target="_blank"
                rel="noreferrer"
                className="flex h-12 touch-manipulation items-center justify-center gap-2 rounded-2xl border border-border bg-card text-base font-semibold focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
              >
                <Navigation className="size-5" aria-hidden />
                Upute
              </a>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
