import { getVendor } from "@/data";
import { parseNfcBill } from "@/lib/nfc";

/**
 * Relay for the charge a stall tablet is showing, so a phone without NFC hardware (iPhone, desktop)
 * can "tap" and pick the bill up: stall, amount and order id, the same data as the QR code.
 *
 * There is no database. Open charges live in this server's memory and expire quickly unless the tablet
 * keeps announcing them, so a stale charge never lingers. On serverless hosting a request can land on
 * another instance that has not heard the announcement yet. The tablet repeats it every few seconds to
 * make that rare, and the phone simply tries again.
 */
type OpenCharge = { vendorId: number; amount: number; orderId: string; createdAt: number; seenAt: number };

const TTL_MS = 15_000;
const MAX_CHARGES = 100;

const store = globalThis as unknown as { __fairfestCharges?: Map<string, OpenCharge> };
const charges = (store.__fairfestCharges ??= new Map<string, OpenCharge>());

const noStore = { "Cache-Control": "no-store" };

function prune(now: number) {
  for (const [orderId, charge] of charges) {
    if (now - charge.seenAt > TTL_MS) charges.delete(orderId);
  }
  // Keep memory bounded: drop the oldest announcements first.
  if (charges.size > MAX_CHARGES) {
    const oldest = [...charges.values()].sort((a, b) => a.createdAt - b.createdAt);
    for (const charge of oldest.slice(0, charges.size - MAX_CHARGES)) charges.delete(charge.orderId);
  }
}

/** The tablet announces (or refreshes) its open charge. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const bill = parseNfcBill(`${body?.vendorId}-${body?.amount}-${body?.orderId}`);
  if (!bill || !getVendor(bill.vendorId)) {
    return Response.json({ error: "Neispravan zahtjev." }, { status: 400, headers: noStore });
  }
  const now = Date.now();
  prune(now);
  const existing = charges.get(bill.orderId);
  charges.set(bill.orderId, { ...bill, createdAt: existing?.createdAt ?? now, seenAt: now });
  return Response.json({ ok: true }, { headers: noStore });
}

/** The phone asks for the newest open charge, optionally only for one stall. */
export async function GET(request: Request) {
  const now = Date.now();
  prune(now);
  const rawVendor = new URL(request.url).searchParams.get("vendor");
  const vendorId = rawVendor === null ? null : Number(rawVendor);
  let latest: OpenCharge | null = null;
  for (const charge of charges.values()) {
    if (vendorId !== null && charge.vendorId !== vendorId) continue;
    if (!latest || charge.createdAt > latest.createdAt) latest = charge;
  }
  return Response.json(
    { charge: latest ? { vendorId: latest.vendorId, amount: latest.amount, orderId: latest.orderId } : null },
    { headers: noStore },
  );
}

/** The tablet closes the charge: paid, cancelled or the page left. */
export async function DELETE(request: Request) {
  const orderId = new URL(request.url).searchParams.get("orderId");
  if (orderId) charges.delete(orderId);
  return Response.json({ ok: true }, { headers: noStore });
}
