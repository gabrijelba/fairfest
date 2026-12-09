export type PaymentSource = "scan" | "manual" | "nfc";

export type PaymentRecord = {
  orderId: string;
  vendorId: number;
  vendorName: string;
  amount: number;
  hash: string | null;
  at: number;
  source?: PaymentSource;
};

const KEY = "fairfest-payments";
const emptyPayments: PaymentRecord[] = [];
const listeners = new Set<() => void>();
let snapshot: PaymentRecord[] = emptyPayments;
let snapshotRaw: string | null = null;

export function subscribePayments(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function isSource(value: unknown): value is PaymentSource {
  return value === "scan" || value === "manual" || value === "nfc";
}

function isRecord(value: unknown): value is PaymentRecord {
  if (!value || typeof value !== "object") return false;
  const item = value as PaymentRecord;
  return (
    typeof item.orderId === "string" &&
    Number.isInteger(item.vendorId) &&
    typeof item.vendorName === "string" &&
    Number.isInteger(item.amount) &&
    (item.hash === null || typeof item.hash === "string") &&
    Number.isInteger(item.at) &&
    (item.source === undefined || isSource(item.source))
  );
}

export function readPayments() {
  if (typeof window === "undefined") return emptyPayments;
  const raw = localStorage.getItem(KEY);
  if (!raw) return emptyPayments;
  if (raw === snapshotRaw) return snapshot;
  snapshotRaw = raw;
  try {
    const parsed = JSON.parse(raw);
    const records = Array.isArray(parsed) ? parsed.filter(isRecord) : [];
    snapshot = records.length === 0 ? emptyPayments : records;
  } catch {
    snapshot = emptyPayments;
  }
  return snapshot;
}

export function serverPayments() {
  return emptyPayments;
}

export function rememberPayment(payment: PaymentRecord) {
  const next = [payment, ...readPayments().filter((item) => item.orderId !== payment.orderId)].slice(0, 30);
  const raw = JSON.stringify(next);
  localStorage.setItem(KEY, raw);
  snapshot = next;
  snapshotRaw = raw;
  listeners.forEach((listener) => listener());
  return next;
}
