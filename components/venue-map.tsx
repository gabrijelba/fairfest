"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { KeepScale, TransformComponent, TransformWrapper, type ReactZoomPanPinchRef } from "react-zoom-pan-pinch";
import {
  ChevronLeft,
  FfCocktail,
  FfDrink,
  FfEntranceExit,
  FfFirstAid,
  FfFood,
  FfInfoPoint,
  FfMapFit,
  FfParking,
  FfPay,
  FfSponsor,
  FfStage,
  FfWc,
  Heart,
  List,
  Map as MapIcon,
  Minus,
  Navigation,
  Plus,
  type AppIcon,
} from "@/components/icons";
import { StallCarousel, type MapCard } from "@/components/stall-carousel";
import { TERRAIN_H, TERRAIN_W, VenueTerrain } from "@/components/venue-terrain";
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

/** Screen pixels per terrain unit at scale 1, the zoom that shows the whole festival ground. */
const UNIT = 1.68;
const MAP_W = TERRAIN_W * UNIT;
const MAP_H = TERRAIN_H * UNIT;
/** "Cijeli park" zoom, and the scale below which the pins turn into dots. */
const PARK_SCALE = 0.58;
const DOT_SCALE = 0.68;
/** Middle of the festival ground, in terrain units. */
const CENTER = { x: 284, y: 557 };
/** Height of the floating filter row. */
const TOP_BAR = 68;
/** Demo position of the visitor, next to the stage. */
const VISITOR = { x: 257, y: 541 };

const FOCUS = "focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring";
const ROUND_BUTTON = cn(
  "flex size-12 shrink-0 items-center justify-center rounded-full bg-card text-foreground shadow-[0_2px_10px_rgb(10_10_10/0.16)] touch-manipulation",
  FOCUS,
);

/** Burgers and pizza are the family-friendly picks on this demo map. */
const KIDS_STALLS = new Set([1, 2]);

const categoryLabel = {
  food: "Hrana",
  drink: "Piće",
  cocktail: "Koktel",
  merch: "Suveniri",
} as const;

type StallKind = keyof typeof categoryLabel;

const categoryIcon: Partial<Record<StallKind, AppIcon>> = {
  food: FfFood,
  drink: FfDrink,
  cocktail: FfCocktail,
};

const filters = [
  { id: "all", label: "Sve" },
  { id: "food", label: "Hrana" },
  { id: "drink", label: "Piće" },
  { id: "kids", label: "Za djecu" },
  { id: "useful", label: "Korisno" },
] as const;

type MapFilter = (typeof filters)[number]["id"];

type Point = { x: number; y: number };
type Facility = { id: string; label: string; icon: AppIcon; point: Point | null };

/** Parking Pecara is next to the stadium, outside this map, so it has a card but no pin. */
const facilities: Facility[] = [
  { id: "bina", label: "Bina", icon: FfStage, point: { x: 217, y: 542 } },
  { id: "ulaz", label: "Ulaz / Izlaz", icon: FfEntranceExit, point: { x: 190, y: 519 } },
  { id: "wc", label: "WC", icon: FfWc, point: { x: 357, y: 497 } },
  { id: "aid", label: "Prva pomoć", icon: FfFirstAid, point: { x: 218, y: 487 } },
  { id: "info", label: "Info", icon: FfInfoPoint, point: { x: 232, y: 577 } },
  { id: "parking", label: "Parking uz park", icon: FfParking, point: { x: 191, y: 604 } },
  { id: "pecara", label: "Parking Pecara", icon: FfParking, point: null },
];

const mapLabels = [
  { text: "Park Sajmište", x: 310, y: 630, turn: 0, className: "text-sm font-medium text-[var(--map-label)]" },
  { text: "Igralište", x: 270, y: 458, turn: 0, className: "text-xs text-[var(--map-label)]" },
  { text: "Lištica", x: 391, y: 471, turn: 60, className: "text-[13px] font-medium text-[var(--map-label-water)]" },
  { text: "Lištica", x: 245, y: 273, turn: 68, className: "text-[13px] font-medium text-[var(--map-label-water)]" },
  {
    text: "Silvija Strahimira Kranjčevića",
    x: 173.5,
    y: 426,
    turn: -82.5,
    className: "text-xs font-medium text-[var(--map-label-road)]",
  },
];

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
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

function stallKind(vendor: Vendor): StallKind {
  if (vendor.category === "merch") return "merch";
  if (vendor.category !== "drink") return "food";
  const name = fold(vendor.name);
  if (name.includes("cocktail") || name.includes("koktel")) return "cocktail";
  return "drink";
}

function CategoryGlyph({ kind, size }: { kind: StallKind; size: number }) {
  const Icon = categoryIcon[kind];
  if (!Icon) return null;
  return <Icon size={size} aria-hidden />;
}

function stallMatches(vendor: Vendor, filter: MapFilter) {
  if (filter === "useful") return false;
  if (filter === "all") return true;
  if (filter === "food") return vendor.category === "food";
  if (filter === "drink") return vendor.category === "drink";
  return KIDS_STALLS.has(vendor.id);
}

function markerPoint(vendor: Vendor): Point {
  return {
    x: vendor.mapPos.x + vendor.mapPos.w / 2,
    y: vendor.mapPos.y + vendor.mapPos.h / 2,
  };
}

function stallKey(id: number) {
  return `stall-${id}`;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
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
  headliner,
  initialStallId,
}: {
  slug: string;
  vendors: Vendor[];
  place: string;
  /** Tonight's last act, for example "S.A.R.S. u 21:45". Shown on the stage card. */
  headliner: string | null;
  initialStallId: number | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const reducedMotion = useReducedMotion();
  const stallQuery = searchParams.get("stall");
  const [openId, setOpenId] = useState<number | null>(initialStallId);
  const [selected, setSelected] = useState(stallKey(initialStallId ?? vendors[0].id));
  const [filter, setFilter] = useState<MapFilter>("all");
  const [view, setView] = useState<"map" | "list">("map");
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState<number[]>([]);
  const [dots, setDots] = useState(false);
  const [ready, setReady] = useState(false);

  const boxRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<ReactZoomPanPinchRef>(null);
  /** Scale the camera should keep: set by us, or by the visitor's last pinch. Null until the first aim. */
  const scaleRef = useRef<number | null>(null);

  useEffect(() => {
    setFavorites(readFavorites(slug));
  }, [slug]);

  useEffect(() => {
    const id = Number(stallQuery);
    const linked = vendors.find((vendor) => vendor.id === id);
    setOpenId(linked ? id : null);
    if (!linked) return;
    setFilter((current) => (stallMatches(linked, current) ? current : "all"));
    setSelected(stallKey(id));
  }, [stallQuery, vendors]);

  const useful = filter === "useful";
  const shownStalls = vendors.filter((vendor) => stallMatches(vendor, filter));
  const openStall = vendors.find((vendor) => vendor.id === openId) ?? null;
  const selectedStall = vendors.find((vendor) => stallKey(vendor.id) === selected);
  const focus = selectedStall ? markerPoint(selectedStall) : (facilities.find((item) => item.id === selected)?.point ?? CENTER);

  /** Free map area between the filter row and the cards. */
  function measure() {
    const box = boxRef.current;
    const track = trackRef.current;
    if (!box || !track) return null;
    const cardsTop = track.offsetTop + parseFloat(getComputedStyle(track).paddingTop);
    return { width: box.clientWidth, height: box.clientHeight, free: cardsTop - TOP_BAR };
  }

  /** Scale that fits all huts into the free area. Phones with a short browser window get a little less. */
  function festivalScale(free: number) {
    return clamp((free - 85) / 200, 0.72, 1);
  }

  /** Leans towards the selected stall instead of centring it, so its neighbours stay in view. */
  function aim(animated: boolean, scale = scaleRef.current) {
    const size = measure();
    if (!size || !mapRef.current) return;
    const next = scale ?? festivalScale(size.free);
    scaleRef.current = next;
    // In a short browser window the round buttons reach the huts, so the ground moves a little to the left.
    const short = size.free < 350;
    const lean = next < DOT_SCALE ? 0.2 : useful || short ? 0.25 : 0.42;
    const x = size.width / 2 - (short ? 18 : 0) - (CENTER.x + (focus.x - CENTER.x) * lean) * UNIT * next;
    const y = TOP_BAR + size.free / 2 + 10 - (CENTER.y + (focus.y - CENTER.y) * lean) * UNIT * next;
    void mapRef.current.setTransform(
      clamp(x, Math.min(0, size.width - MAP_W * next), 0),
      clamp(y, Math.min(0, size.height - MAP_H * next), 0),
      next,
      // 1 ms, not 0: only a timed move cancels one that is still running.
      animated && !reducedMotion ? 420 : 1,
      "easeOutCubic",
    );
  }
  const aimRef = useRef(aim);
  useEffect(() => {
    aimRef.current = aim;
  });

  useEffect(() => {
    if (ready) aimRef.current(true);
  }, [selected, filter, ready]);

  // Rotation, the browser bar and the offline banner all change the free area. The zoom library cancels
  // a running move when its box is resized, so we aim again one frame later, after it has reacted.
  useEffect(() => {
    const box = boxRef.current;
    if (!box || !ready) return;
    let frame = 0;
    let known = { width: box.clientWidth, height: box.clientHeight };
    const observer = new ResizeObserver(() => {
      if (box.clientWidth === known.width && box.clientHeight === known.height) return;
      known = { width: box.clientWidth, height: box.clientHeight };
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const size = measure();
        if (!size) return;
        const keepPark = scaleRef.current !== null && scaleRef.current < DOT_SCALE;
        aimRef.current(false, keepPark ? scaleRef.current : festivalScale(size.free));
      });
    });
    observer.observe(box);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [ready]);

  function writeStall(id: number | null) {
    const next = new URLSearchParams(searchParams.toString());
    if (id == null) next.delete("stall");
    else next.set("stall", String(id));
    const q = next.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  }

  function openStallSheet(id: number) {
    setSelected(stallKey(id));
    setOpenId(id);
    writeStall(id);
  }

  function pickFilter(id: MapFilter) {
    setFilter(id);
    const keys =
      id === "useful"
        ? facilities.map((item) => item.id)
        : vendors.filter((vendor) => stallMatches(vendor, id)).map((vendor) => stallKey(vendor.id));
    if (!keys.includes(selected) && keys.length > 0) setSelected(keys[0]);
  }

  function togglePark() {
    const size = measure();
    if (!size) return;
    aim(true, dots ? festivalScale(size.free) : PARK_SCALE);
  }

  function toggleFavorite(id: number) {
    setFavorites((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      localStorage.setItem(favoritesKey(slug), JSON.stringify(next));
      return next;
    });
  }

  const folded = fold(query.trim());
  const listedStalls = shownStalls.filter((vendor) => {
    if (!folded) return true;
    if (/^\d+$/.test(query.trim()) && String(vendor.id).startsWith(query.trim())) return true;
    return fold(vendor.name).includes(folded);
  });
  const listedFacilities = facilities.filter((facility) => fold(facility.label).includes(folded));

  const cards: MapCard[] = useful
    ? facilities.map((item) => ({
        key: item.id,
        type: "place",
        name: item.label,
        icon: item.icon,
        ...(item.id === "bina"
          ? { line: headliner ?? "Program", href: `/f/${slug}/program` }
          : item.id === "pecara"
            ? { line: "Izvan karte · Google Maps", href: mapsSearch(`Parking Pecara, ${place}`) }
            : { line: "Upute do parka", href: mapsDirections(place) }),
      }))
    : shownStalls.map((vendor) => ({
        key: stallKey(vendor.id),
        type: "stall",
        number: vendor.id,
        name: vendor.name,
        kind: categoryLabel[stallKind(vendor)] + (vendor.sponsored ? " · Sponzor" : ""),
        icon: categoryIcon[stallKind(vendor)] ?? null,
        offer: vendor.menu.map((item) => item.name).join(", "),
        price: `od ${formatKM(Math.min(...vendor.menu.map((item) => item.priceKM)))}`,
        image: vendor.image,
        saved: favorites.includes(vendor.id),
        onOpen: () => openStallSheet(vendor.id),
        onToggleSaved: () => toggleFavorite(vendor.id),
      }));

  return (
    <div ref={boxRef} className="absolute inset-0 overflow-hidden bg-map-land">
      <div className={cn("absolute inset-0 transition-opacity duration-200", ready ? "opacity-100" : "opacity-0")}>
        <TransformWrapper
          ref={mapRef}
          minScale={0.5}
          maxScale={2.4}
          limitToBounds
          doubleClick={{ disabled: true }}
          wheel={{ step: 0.08 }}
          // No glide after a flick: the map is small and the huts would fly out of view.
          panning={{ velocityDisabled: true }}
          onInit={() => {
            // The library applies its own start position right after this call.
            requestAnimationFrame(() => {
              aimRef.current(false);
              setReady(true);
            });
          }}
          onTransform={(_, state) => setDots(state.scale < DOT_SCALE)}
          onPinchStop={(ref) => {
            scaleRef.current = ref.state.scale;
          }}
          onWheelStop={(ref) => {
            scaleRef.current = ref.state.scale;
          }}
        >
          <TransformComponent
            wrapperStyle={{ width: "100%", height: "100%" }}
            contentStyle={{ position: "relative", width: MAP_W, height: MAP_H }}
          >
            <svg
              width={MAP_W}
              height={MAP_H}
              viewBox={`0 0 ${TERRAIN_W} ${TERRAIN_H}`}
              className="absolute inset-0 block"
              role="img"
              aria-label="Karta Parka Sajmište u Širokom Brijegu"
            >
              <VenueTerrain />
              {vendors.map((vendor) => {
                const { w, h } = vendor.mapPos;
                const point = markerPoint(vendor);
                return (
                  <g
                    key={vendor.id}
                    transform={`translate(${point.x} ${point.y}) rotate(6)`}
                    fill="var(--map-hut)"
                    stroke="var(--primary)"
                  >
                    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="1.6" strokeWidth="1" />
                    <path d={`M${-w / 2} 0H${w / 2}`} strokeWidth="0.8" />
                  </g>
                );
              })}
            </svg>

            {mapLabels.map((label) => (
              <MapSpot key={label.text + label.x} point={label} layer={1}>
                <span
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute block leading-none whitespace-nowrap [text-shadow:0_0_3px_var(--map-halo),0_0_3px_var(--map-halo)]",
                    label.className,
                  )}
                  style={{ transform: `translate(-50%, -50%) rotate(${label.turn}deg)` }}
                >
                  {label.text}
                </span>
              </MapSpot>
            ))}

            <MapSpot point={VISITOR} layer={2}>
              <VisitorMark />
            </MapSpot>

            {useful || dots
              ? null
              : facilities.map((item) =>
                  item.point ? (
                    <MapSpot key={item.id} point={item.point} layer={3}>
                      <span
                        role="img"
                        aria-label={item.label}
                        className="pointer-events-none absolute -top-3.5 -left-3.5 flex size-7 items-center justify-center rounded-full bg-card text-foreground shadow-[0_1px_5px_rgb(10_10_10/0.2)]"
                      >
                        <item.icon size={16} aria-hidden />
                      </span>
                    </MapSpot>
                  ) : null,
                )}

            {useful
              ? facilities.map((item) =>
                  item.point ? (
                    <MapSpot key={item.id} point={item.point} layer={selected === item.id ? 60 : 20}>
                      <Pin
                        label={item.label}
                        tone="facility"
                        selected={selected === item.id}
                        dot={dots && selected !== item.id}
                        grow={!dots}
                        onPick={() => setSelected(item.id)}
                      >
                        <item.icon size={15} aria-hidden />
                      </Pin>
                    </MapSpot>
                  ) : null,
                )
              : shownStalls.map((vendor) => {
                  const on = selected === stallKey(vendor.id);
                  return (
                    <MapSpot key={vendor.id} point={markerPoint(vendor)} layer={on ? 60 : 20 + vendor.id}>
                      <Pin
                        label={`${vendor.name}, broj ${vendor.id}${vendor.sponsored ? ", sponzor" : ""}`}
                        tone="stall"
                        selected={on}
                        dot={dots && !on}
                        grow={!dots}
                        onPick={() => (on ? openStallSheet(vendor.id) : setSelected(stallKey(vendor.id)))}
                      >
                        {vendor.id}
                      </Pin>
                    </MapSpot>
                  );
                })}
          </TransformComponent>
        </TransformWrapper>
      </div>

      <StallCarousel cards={cards} selected={selected} onSelect={setSelected} trackRef={trackRef} />

      {/* Sits on top of the card row, whatever height the cards have. */}
      <MapTools trackRef={trackRef} cardsKey={filter}>
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
          className={cn(
            "pointer-events-auto ml-2.5 rounded-md bg-[var(--map-halo)] px-1.5 py-0.5 text-[11px] leading-[14px] text-foreground",
            FOCUS,
          )}
        >
          © OpenStreetMap
        </a>
        <div className="pointer-events-auto mr-3 flex flex-col gap-2">
          <button type="button" aria-label="Popis kućica" onClick={() => setView("list")} className={ROUND_BUTTON}>
            <List size={22} aria-hidden />
          </button>
          <button
            type="button"
            aria-label={dots ? "Približi kućice" : "Pokaži cijeli park"}
            onClick={togglePark}
            className={ROUND_BUTTON}
          >
            <FfMapFit size={20} aria-hidden />
          </button>
        </div>
      </MapTools>

      {view === "list" ? (
        <div className="absolute inset-0 z-20 flex flex-col bg-background pt-[4.25rem]">
          <StallList
            query={query}
            onQuery={setQuery}
            stalls={listedStalls}
            facilities={listedFacilities}
            showFacilities={useful}
            favorites={favorites}
            onSelect={openStallSheet}
            onToggleFavorite={toggleFavorite}
          />
          <button
            type="button"
            onClick={() => setView("map")}
            className={cn(
              "absolute left-1/2 flex h-12 -translate-x-1/2 items-center gap-2 rounded-full bg-foreground px-5 text-base font-medium text-background shadow-[0_2px_10px_rgb(10_10_10/0.2)] touch-manipulation",
              FOCUS,
            )}
            style={{ bottom: "calc(var(--nav-space) + 10px)" }}
          >
            <MapIcon size={20} aria-hidden />
            Karta
          </button>
        </div>
      ) : null}

      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center gap-2 pt-3 pl-3">
        <Link href={`/f/${slug}`} aria-label="Natrag" className={cn(ROUND_BUTTON, "pointer-events-auto")}>
          <ChevronLeft className="size-6" aria-hidden />
        </Link>
        <div
          role="group"
          aria-label="Filtri"
          className="pointer-events-auto -my-2 flex min-w-0 flex-1 gap-2 overflow-x-auto overscroll-x-contain py-2 pr-3 pl-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {filters.map((item) => {
            const on = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={on}
                onClick={(event) => {
                  pickFilter(item.id);
                  event.currentTarget.scrollIntoView({
                    behavior: reducedMotion ? "auto" : "smooth",
                    block: "nearest",
                    inline: "center",
                  });
                }}
                className={cn(
                  "flex h-12 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium shadow-[0_2px_8px_rgb(10_10_10/0.14)] touch-manipulation",
                  FOCUS,
                  on ? "bg-primary text-primary-foreground" : "bg-card text-foreground",
                )}
              >
                {item.id === "food" ? <FfFood size={16} aria-hidden /> : null}
                {item.id === "drink" ? <FfDrink size={16} aria-hidden /> : null}
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <StallSheet
        stall={openStall}
        place={place}
        favorite={openStall ? favorites.includes(openStall.id) : false}
        onOpenChange={(open) => {
          if (!open) {
            setOpenId(null);
            writeStall(null);
          }
        }}
        onToggleFavorite={() => openStall && toggleFavorite(openStall.id)}
      />
    </div>
  );
}

/** A point on the terrain whose content keeps its size while the map is zoomed. */
function MapSpot({ point, layer, children }: { point: Point; layer: number; children: React.ReactNode }) {
  return (
    <KeepScale className="absolute size-0" style={{ left: point.x * UNIT, top: point.y * UNIT, zIndex: layer }}>
      {children}
    </KeepScale>
  );
}

function VisitorMark() {
  return (
    <svg
      width="44"
      height="44"
      viewBox="0 0 44 44"
      role="img"
      aria-label="Tvoja lokacija"
      className="pointer-events-none absolute -top-[22px] -left-[22px] max-w-none"
    >
      <circle cx="22" cy="22" r="21" fill="var(--map-facility)" opacity="0.2" />
      <circle cx="22" cy="22" r="11" fill="var(--map-facility)" stroke="#ffffff" strokeWidth="2.5" />
      <path d="M22 16.5L26 26L22 24.2L18 26Z" fill="var(--map-facility-foreground)" />
    </svg>
  );
}

const PIN_SHAPE =
  "M22 53C21 53 20.2 52.3 19.6 51.3L15.3 43.3A21 21 0 1 1 28.7 43.3L24.4 51.3C23.8 52.3 23 53 22 53Z";

/** Pin with a white disc for the stall number or a facility icon. Its tip is the anchor point. */
function Pin({
  label,
  tone,
  selected,
  dot,
  grow,
  onPick,
  children,
}: {
  label: string;
  tone: "stall" | "facility";
  selected: boolean;
  dot: boolean;
  grow: boolean;
  onPick: () => void;
  children: React.ReactNode;
}) {
  const color = tone === "stall" ? "var(--primary)" : "var(--map-facility)";
  return (
    <motion.button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      onClick={onPick}
      initial={false}
      animate={{ scale: selected && grow ? 1.28 : 0.92 }}
      transition={{ type: "spring", stiffness: 460, damping: 30 }}
      className={cn("absolute -top-[53px] -left-[22px] h-14 w-11 cursor-pointer touch-manipulation rounded-2xl", FOCUS)}
      style={{ transformOrigin: "22px 53px" }}
    >
      {dot ? (
        <span
          className="absolute top-[45px] left-3.5 size-4 rounded-full border-5 bg-[#ffffff] shadow-[0_1px_3px_rgb(10_10_10/0.3)]"
          style={{ borderColor: color }}
        />
      ) : (
        <>
          <svg width="44" height="56" viewBox="0 0 44 56" className="block overflow-visible" aria-hidden>
            <ellipse cx="22" cy="53" rx="8" ry="2.6" fill="#0a0a0a" opacity="0.28" />
            <path d={PIN_SHAPE} fill={color} />
            <circle cx="22" cy="23.5" r="12" fill="#ffffff" />
          </svg>
          <span className="absolute inset-x-0 top-[11.5px] flex h-6 items-center justify-center text-sm leading-none font-medium text-[#0a0a0a]">
            {children}
          </span>
        </>
      )}
    </motion.button>
  );
}

/** Keeps its children 12 px above the cards. The card height depends on the filter and the screen. */
function MapTools({
  trackRef,
  cardsKey,
  children,
}: {
  trackRef: React.RefObject<HTMLDivElement | null>;
  cardsKey: string;
  children: React.ReactNode;
}) {
  const [bottom, setBottom] = useState<number | null>(null);

  useEffect(() => {
    const track = trackRef.current;
    const parent = track?.offsetParent;
    if (!track || !parent) return;
    const place = () =>
      setBottom(parent.clientHeight - track.offsetTop - parseFloat(getComputedStyle(track).paddingTop) + 12);
    const observer = new ResizeObserver(place);
    observer.observe(track);
    observer.observe(parent);
    place();
    return () => observer.disconnect();
  }, [trackRef, cardsKey]);

  return (
    <div
      className={cn("pointer-events-none absolute inset-x-0 z-10 flex items-end justify-between", bottom === null && "invisible")}
      style={{ bottom: bottom ?? 0 }}
    >
      {children}
    </div>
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
    <div className="flex min-h-0 flex-1 flex-col gap-3 px-3 pt-3">
      <Input
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        placeholder="Ime ili broj"
        aria-label="Traži štand po imenu ili broju"
        className="h-12 rounded-2xl bg-card px-4 text-base"
      />
      <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pb-[calc(var(--nav-space)+4.5rem)]">
        {empty ? <li className="px-1 py-6 text-base text-muted-foreground">Nema rezultata.</li> : null}
        {showFacilities
          ? facilityRows.map((facility) => (
              <li key={facility.id} className="flex items-center gap-3 rounded-2xl bg-card p-3">
                <span className="flex size-12 items-center justify-center rounded-xl bg-map-facility text-map-facility-foreground">
                  <facility.icon size={22} aria-hidden />
                </span>
                <span className="text-base font-medium">{facility.label}</span>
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
                    <span className="relative flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-lg font-medium text-primary-foreground">
                      <CategoryGlyph kind={stallKind(vendor)} size={22} />
                      <span className="absolute -bottom-1 -left-1 flex size-5 items-center justify-center rounded-full bg-foreground text-[11px] text-background">
                        {vendor.id}
                      </span>
                      {vendor.sponsored ? (
                        <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-map-star text-chart-2">
                          <FfSponsor size={12} aria-hidden />
                        </span>
                      ) : null}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm text-muted-foreground">{categoryLabel[stallKind(vendor)]}</span>
                      <span className="block truncate text-base font-medium">{vendor.name}</span>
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

const MAX_QTY = 9;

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
        className="max-h-[min(85dvh,36rem)] gap-0 overflow-y-auto rounded-t-3xl pb-0"
        style={{ left: "50%", right: "auto", width: "min(100%, 28rem)", translate: "-50% 0" }}
      >
        {/* Keyed by stall, so the picked quantities reset when another stall opens. */}
        {stall ? (
          <StallBody key={stall.id} stall={stall} place={place} favorite={favorite} onToggleFavorite={onToggleFavorite} />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function StallBody({
  stall,
  place,
  favorite,
  onToggleFavorite,
}: {
  stall: Vendor;
  place: string;
  favorite: boolean;
  onToggleFavorite: () => void;
}) {
  const [quantities, setQuantities] = useState<number[]>(() => stall.menu.map(() => 0));
  const count = quantities.reduce((sum, qty) => sum + qty, 0);
  const totalCents = quantities.reduce((sum, qty, index) => sum + qty * Math.round(stall.menu[index].priceKM * 100), 0);
  // Menu index, dash, quantity, joined with underscores: "0-2_3-1".
  const items = quantities
    .map((qty, index) => (qty > 0 ? `${index}-${qty}` : null))
    .filter((part): part is string => part !== null)
    .join("_");

  function setQty(index: number, qty: number) {
    setQuantities((current) => current.map((value, position) => (position === index ? Math.min(MAX_QTY, Math.max(0, qty)) : value)));
  }

  return (
    <>
      <div className="mx-auto mt-3 h-1.5 w-10 shrink-0 rounded-full bg-border" />
      <SheetHeader className="px-5 pt-2">
        <div className="flex items-start gap-3">
          <span className="relative flex size-16 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <CategoryGlyph kind={stallKind(stall)} size={28} />
            <span className="absolute -bottom-1 -left-1 flex size-6 items-center justify-center rounded-full bg-foreground text-xs text-background">
              {stall.id}
            </span>
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <SheetTitle className="text-2xl font-medium tracking-tight">{stall.name}</SheetTitle>
              {stall.sponsored ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground">
                  <FfSponsor size={14} aria-hidden />
                  Sponzor
                </span>
              ) : null}
            </div>
            <SheetDescription className="text-base">{categoryLabel[stallKind(stall)]}</SheetDescription>
          </div>
          <HeartButton
            saved={favorite}
            label={favorite ? "Ukloni iz spremljenih" : "Spremi"}
            onClick={onToggleFavorite}
          />
        </div>
      </SheetHeader>
      <ul className="mx-5 flex flex-col">
        {stall.menu.map((item, index) => (
          <li key={item.name} className="flex items-center justify-between gap-3 border-b border-border py-3 text-base">
            <span className="min-w-0">
              <span className="block">{item.name}</span>
              <span className="block text-sm text-muted-foreground tabular-nums">{formatKM(item.priceKM)}</span>
            </span>
            <Stepper name={item.name} qty={quantities[index]} onChange={(qty) => setQty(index, qty)} />
          </li>
        ))}
      </ul>
      <div className="px-5 pt-3 pb-3">
        <a
          href={mapsDirections(`${stall.name}, ${place}`)}
          target="_blank"
          rel="noreferrer"
          className="flex h-12 touch-manipulation items-center justify-center gap-2 rounded-2xl border border-border bg-card text-base font-medium focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          <Navigation className="size-5" aria-hidden />
          Upute
        </a>
      </div>
      {/* Sticky, not fixed: the page animates a transform, which would make a fixed bar jump. */}
      <div className="sticky bottom-0 mt-auto border-t border-border bg-popover px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {count === 0 ? (
          <Link
            href={`/wallet?vendor=${stall.id}`}
            className="flex h-14 touch-manipulation items-center justify-center gap-2 rounded-2xl bg-primary text-lg font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
          >
            <FfPay size={22} aria-hidden />
            Plati ovdje
          </Link>
        ) : (
          <Link
            href={`/wallet?vendor=${stall.id}&items=${items}`}
            className="grid h-14 touch-manipulation grid-cols-[2rem_1fr_auto] items-center gap-3 rounded-2xl bg-primary px-3 text-lg font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
          >
            <span
              aria-label={`${count} u košarici`}
              className="flex size-8 items-center justify-center rounded-full bg-primary-foreground text-base text-primary tabular-nums"
            >
              {count}
            </span>
            <span className="text-center">Plati</span>
            <span className="tabular-nums">{formatKM(totalCents / 100)}</span>
          </Link>
        )}
      </div>
    </>
  );
}

/** Quantity 0 shows a single round plus; from 1 it grows into minus, count and plus. */
function Stepper({ name, qty, onChange }: { name: string; qty: number; onChange: (qty: number) => void }) {
  const button =
    "flex size-12 shrink-0 touch-manipulation items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-40";
  if (qty === 0) {
    return (
      <button type="button" aria-label={`Dodaj ${name}`} onClick={() => onChange(1)} className={cn(button, "bg-muted")}>
        <Plus className="size-5" aria-hidden />
      </button>
    );
  }
  return (
    <div className="flex h-12 shrink-0 items-center rounded-full bg-muted">
      <button type="button" aria-label={`Ukloni ${name}`} onClick={() => onChange(qty - 1)} className={button}>
        <Minus className="size-5" aria-hidden />
      </button>
      <motion.span
        key={qty}
        initial={{ scale: 1.25 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
        aria-live="polite"
        className="min-w-5 text-center text-base font-medium tabular-nums"
      >
        {qty}
      </motion.span>
      <button type="button" aria-label={`Dodaj ${name}`} disabled={qty >= MAX_QTY} onClick={() => onChange(qty + 1)} className={button}>
        <Plus className="size-5" aria-hidden />
      </button>
    </div>
  );
}
