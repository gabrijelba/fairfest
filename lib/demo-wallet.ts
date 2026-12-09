import { toCents, WELCOME_KM } from "@/lib/contracts";

/** Fixed visitor used when Google login or env is unavailable. */
export const DEMO_ADDRESS = "0x000000000000000000000000000000000000de30" as const;

const MODE_KEY = "fairfest-demo";
const CENTS_KEY = "fairfest-demo-cents";

export function readDemoSession() {
  if (typeof window === "undefined") return null;
  if (localStorage.getItem(MODE_KEY) !== "1") return null;
  const cents = Number(localStorage.getItem(CENTS_KEY) ?? "0");
  return {
    address: DEMO_ADDRESS,
    cents: Number.isFinite(cents) ? cents : 0,
  };
}

/** First demo login starts at the 20 KM welcome balance. Later visits keep the saved cents. */
export function startDemo() {
  const existing = localStorage.getItem(CENTS_KEY);
  const cents = existing == null ? toCents(WELCOME_KM) : Number(existing);
  const safe = Number.isFinite(cents) ? cents : toCents(WELCOME_KM);
  localStorage.setItem(MODE_KEY, "1");
  localStorage.setItem(CENTS_KEY, String(safe));
  return safe;
}

export function addDemoCents(cents: number) {
  const current = Number(localStorage.getItem(CENTS_KEY) ?? "0");
  const next = (Number.isFinite(current) ? current : 0) + cents;
  localStorage.setItem(MODE_KEY, "1");
  localStorage.setItem(CENTS_KEY, String(next));
  return next;
}

/** Spend FairKM cents from the local demo balance. */
export function spendDemoCents(cents: number) {
  const current = Number(localStorage.getItem(CENTS_KEY) ?? "0");
  const safe = Number.isFinite(current) ? current : 0;
  if (!Number.isInteger(cents) || cents <= 0 || cents > safe) {
    throw new Error("Nema dovoljno sredstava.");
  }
  const next = safe - cents;
  localStorage.setItem(CENTS_KEY, String(next));
  return next;
}

export function clearDemoMode() {
  localStorage.removeItem(MODE_KEY);
}
