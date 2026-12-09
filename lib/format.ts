import { daysFromDemoToday, festivalStatus, isDemoToday } from "@/data/demo";

const months = ["sij", "velj", "ožu", "tra", "svi", "lip", "srp", "kol", "ruj", "lis", "stu", "pro"];

function formatDay(iso: string) {
  const [, month, day] = iso.split("-");
  return `${Number(day)}. ${months[Number(month) - 1]}`;
}

/** "14. kol – 16. kol". Fixed abbreviations so server and browser render the same text. */
export function formatDateRange(from: string, to: string) {
  const start = formatDay(from);
  if (from === to) return start;
  return `${start} – ${formatDay(to)}`;
}

/** "Danas" while the festival is on, otherwise "Za 17 dana". */
export function formatFestivalTiming(dateFrom: string, dateTo: string) {
  if (festivalStatus(dateFrom, dateTo) === "now") return "Danas";
  const days = daysFromDemoToday(dateFrom);
  const mod = Math.abs(days) % 100;
  const word = mod % 10 === 1 && mod !== 11 ? "dan" : "dana";
  return `Za ${days} ${word}`;
}

/** Calendar label, or "Danas" when the timestamp falls on the demo day. */
export function formatDayLabel(iso: string) {
  if (isDemoToday(iso)) return "Danas";
  return formatDay(iso.slice(0, 10));
}

export function formatClock(iso: string) {
  return iso.slice(11, 16);
}

/** 5 → "5,00 KM". Grouping is fixed so hydration does not depend on the runtime locale. */
export function formatKM(amount: number) {
  const [whole, frac] = amount.toFixed(2).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${grouped},${frac} KM`;
}
