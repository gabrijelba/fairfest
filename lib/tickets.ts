import { festivals, getFestival, getProgram } from "@/data";
import { formatClock, formatDateRange } from "@/lib/format";

/** Rotating gate QR stays valid while now - ts is at most this many seconds. */
export const QR_TTL_SECONDS = 30;

export type OwnedTicket = {
  tokenId: number;
  typeId: number;
  festivalSlug: string;
  hash: string | null;
};

const KEY = "fairfest-tickets";
const emptyTickets: OwnedTicket[] = [];
const listeners = new Set<() => void>();
let snapshot: OwnedTicket[] = emptyTickets;
let snapshotRaw: string | null = null;

export function subscribeTickets(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function isTicket(value: unknown): value is OwnedTicket {
  if (!value || typeof value !== "object") return false;
  const item = value as OwnedTicket;
  return (
    Number.isSafeInteger(item.tokenId) &&
    item.tokenId > 0 &&
    Number.isSafeInteger(item.typeId) &&
    item.typeId > 0 &&
    typeof item.festivalSlug === "string" &&
    item.festivalSlug.length > 0 &&
    (item.hash === null || typeof item.hash === "string")
  );
}

export function readTickets() {
  if (typeof window === "undefined") return emptyTickets;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return snapshot;
  }
  if (!raw) {
    snapshot = emptyTickets;
    snapshotRaw = null;
    return emptyTickets;
  }
  if (raw === snapshotRaw) return snapshot;
  snapshotRaw = raw;
  try {
    const parsed = JSON.parse(raw) as unknown;
    const records = Array.isArray(parsed) ? parsed.filter(isTicket) : [];
    snapshot = records.length === 0 ? emptyTickets : records;
  } catch {
    snapshot = emptyTickets;
  }
  return snapshot;
}

export function serverTickets() {
  return emptyTickets;
}

export function rememberTicket(ticket: OwnedTicket) {
  const next = [ticket, ...readTickets().filter((item) => item.tokenId !== ticket.tokenId)];
  const raw = JSON.stringify(next);
  localStorage.setItem(KEY, raw);
  snapshot = next;
  snapshotRaw = raw;
  listeners.forEach((listener) => listener());
}

export function upcomingTicketFestivals() {
  return festivals.filter(
    (festival) => festival.status === "upcoming" && (festival.ticketTypes?.length ?? 0) > 0,
  );
}

export function findTicketType(typeId: number) {
  for (const festival of festivals) {
    const type = festival.ticketTypes?.find((item) => item.id === typeId);
    if (type) return { festival, type };
  }
  return null;
}

export function describeTicket(ticket: OwnedTicket) {
  const festival = getFestival(ticket.festivalSlug);
  if (!festival) return null;
  const type = festival.ticketTypes?.find((item) => item.id === ticket.typeId);
  // getProgram is sorted by start, so the first item on the first festival day is the earliest.
  const opening = getProgram(festival.slug).find((item) => item.start.startsWith(festival.dateFrom));
  return {
    festivalName: festival.name,
    typeName: type?.name ?? "Ulaznica",
    dateLabel: formatDateRange(festival.dateFrom, festival.dateTo),
    heroImage: festival.heroImage,
    heroFocus: festival.heroFocus ?? "50% 50%",
    location: festival.location,
    /** Gate opening time on the first day, or null when the program has nothing that day. */
    startLabel: opening ? formatClock(opening.start) : null,
  };
}

export function ticketQrValue(tokenId: number, ts: number) {
  return JSON.stringify({ t: "tkt", tokenId, ts });
}

function asInt(value: unknown) {
  if (typeof value === "number" && Number.isSafeInteger(value)) return value;
  if (typeof value === "string" && /^-?\d+$/.test(value)) {
    const number = Number(value);
    if (Number.isSafeInteger(number)) return number;
  }
  return null;
}

export function parseTicketQr(raw: string) {
  try {
    const data = JSON.parse(raw) as { t?: unknown; tokenId?: unknown; ts?: unknown };
    if (data.t !== "tkt") return null;
    return readTicketCheckIn({ tokenId: data.tokenId, ts: data.ts });
  } catch {
    return null;
  }
}

/** Body of POST /api/checkin. ts may arrive as unix seconds or milliseconds. */
export function readTicketCheckIn(input: unknown) {
  if (!input || typeof input !== "object") return null;
  const body = input as { tokenId?: unknown; ts?: unknown };
  const tokenId = asInt(body.tokenId);
  const rawTs = asInt(body.ts);
  if (tokenId === null || tokenId <= 0 || tokenId > 1_000_000_000) return null;
  if (rawTs === null || rawTs <= 0) return null;
  const ts = rawTs > 10_000_000_000 ? Math.floor(rawTs / 1000) : rawTs;
  if (ts < 1_000_000_000 || ts > 4_000_000_000) return null;
  return { tokenId, ts };
}

export function qrIsExpired(ts: number, nowSeconds: number) {
  return nowSeconds - ts > QR_TTL_SECONDS;
}
