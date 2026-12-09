export type QueuedPayment = {
  id: string;
  vendorId: number;
  vendorName: string;
  cents: number;
  createdAt: number;
};

export type QueueEntry = QueuedPayment & {
  phase: "pending" | "done";
  error?: string;
};

const OFFLINE_KEY = "fairfest-offline";
const QUEUE_KEY = "fairfest-offline-queue";

const emptyQueue: QueueEntry[] = [];
const listeners = new Set<() => void>();

let offline = false;
let offlineKnown = false;
let items: QueuedPayment[] = [];
let queueKnown = false;
let rows: QueueEntry[] = emptyQueue;
const extras = new Map<string, { phase: "pending" | "done"; error?: string }>();

export function subscribeDemo(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit() {
  listeners.forEach((listener) => listener());
}

function rebuild() {
  rows = items.length
    ? items.map((item) => {
        const extra = extras.get(item.id);
        return { ...item, phase: extra?.phase ?? "pending", error: extra?.error };
      })
    : emptyQueue;
}

function ensureOffline() {
  if (offlineKnown || typeof window === "undefined") return;
  offlineKnown = true;
  try {
    offline = localStorage.getItem(OFFLINE_KEY) === "1";
  } catch {
    offline = false;
  }
}

function ensureQueue() {
  if (queueKnown || typeof window === "undefined") return;
  queueKnown = true;
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    items = Array.isArray(parsed) ? parsed.filter(isQueued) : [];
  } catch {
    items = [];
  }
  rebuild();
}

function writeQueue() {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(items));
  } catch {
    // Private mode or a full disk should not break the demo.
  }
}

function isQueued(value: unknown): value is QueuedPayment {
  if (!value || typeof value !== "object") return false;
  const item = value as QueuedPayment;
  return (
    typeof item.id === "string" &&
    item.id.length > 0 &&
    Number.isInteger(item.vendorId) &&
    typeof item.vendorName === "string" &&
    Number.isInteger(item.cents) &&
    item.cents > 0 &&
    Number.isInteger(item.createdAt)
  );
}

export function readOffline() {
  ensureOffline();
  return offline;
}

export function serverOffline() {
  return false;
}

export function readQueue() {
  ensureQueue();
  return rows;
}

export function serverQueue() {
  return emptyQueue;
}

export function setOffline(next: boolean) {
  ensureOffline();
  offline = next;
  try {
    localStorage.setItem(OFFLINE_KEY, next ? "1" : "0");
  } catch {
    // Keep the in-memory flag even if storage is blocked.
  }
  emit();
}

export function enqueuePayment(payment: QueuedPayment) {
  ensureQueue();
  items = [payment, ...items.filter((item) => item.id !== payment.id)].slice(0, 30);
  extras.delete(payment.id);
  rebuild();
  writeQueue();
  emit();
}

export function markQueueSynced(id: string) {
  extras.set(id, { phase: "done" });
  rebuild();
  emit();
}

export function markQueueError(id: string, error: string) {
  extras.set(id, { phase: "pending", error });
  rebuild();
  emit();
}

export function removeQueued(id: string) {
  ensureQueue();
  items = items.filter((item) => item.id !== id);
  extras.delete(id);
  rebuild();
  writeQueue();
  emit();
}
