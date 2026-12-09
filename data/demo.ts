/**
 * Stage clock for the demo.
 * Festival status, "danas" and countdowns read this string.
 * Ticket QR timestamps stay on the real clock.
 */
export const DEMO_TODAY = "2026-08-04";

/** Inclusive. A festival is "now" only while DEMO_TODAY falls inside its dates. */
export function festivalStatus(dateFrom: string, dateTo: string): "now" | "upcoming" {
  if (dateFrom <= DEMO_TODAY && DEMO_TODAY <= dateTo) return "now";
  return "upcoming";
}

export function isDemoToday(iso: string) {
  return iso.slice(0, 10) === DEMO_TODAY;
}

/** Gregorian date to a day count. No Date object, so server and browser match. */
function civilDayNumber(iso: string) {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

/** Whole days from DEMO_TODAY to this calendar day. Negative if it already passed. */
export function daysFromDemoToday(iso: string) {
  return civilDayNumber(iso) - civilDayNumber(DEMO_TODAY);
}
