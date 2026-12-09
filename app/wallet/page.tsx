import type { Metadata } from "next";
import { BalanceCard } from "@/components/balance-card";
import { PayPanel } from "@/components/pay-panel";
import { getVendor } from "@/data";
import type { Vendor } from "@/data";
import { toCents } from "@/lib/contracts";
import { parseNfcBill } from "@/lib/nfc";

/**
 * "0-2_3-1" is menu index 0 twice and index 3 once. Anything off (bad index, quantity outside 1 to 9,
 * a repeated index) drops the whole parameter. The amount comes from our own price list, never from the URL.
 */
function parseItems(raw: string | undefined, menu: Vendor["menu"]) {
  if (!raw) return null;
  const seen = new Set<number>();
  const lines: { name: string; qty: number; cents: number }[] = [];
  for (const part of raw.split("_")) {
    const match = /^(\d{1,2})-([1-9])$/.exec(part);
    if (!match) return null;
    const index = Number(match[1]);
    const qty = Number(match[2]);
    const item = menu[index];
    if (!item || seen.has(index)) return null;
    seen.add(index);
    lines.push({ name: item.name, qty, cents: toCents(item.priceKM) * qty });
  }
  if (lines.length === 0) return null;
  return { lines, total: lines.reduce((sum, line) => sum + line.cents, 0) };
}

export const metadata: Metadata = {
  title: "Novčanik",
};

export default async function WalletPage({
  searchParams,
}: {
  searchParams: Promise<{ vendor?: string | string[]; pay?: string | string[]; items?: string | string[]; nfc?: string | string[] }>;
}) {
  const query = await searchParams;
  const raw = Array.isArray(query.vendor) ? query.vendor[0] : query.vendor;
  // Opened by touching a stall phone while FairFest was closed: the link itself carries the bill.
  const scannedBill = parseNfcBill(Array.isArray(query.nfc) ? query.nfc[0] : query.nfc);
  const bill = scannedBill && getVendor(scannedBill.vendorId) ? scannedBill : null;
  const id = bill ? bill.vendorId : Number(raw);
  const vendorId = Number.isInteger(id) && getVendor(id) ? id : null;
  // The Plati button in the bottom bar links here with ?pay=scan and opens the scanner at once.
  const rawPay = Array.isArray(query.pay) ? query.pay[0] : query.pay;
  const autoScan = rawPay === "scan";
  const rawItems = Array.isArray(query.items) ? query.items[0] : query.items;
  const vendor = vendorId ? getVendor(vendorId) : undefined;
  const order = vendor && !bill ? parseItems(rawItems, vendor.menu) : null;

  return (
    <div className="flex flex-col gap-4 px-4 pt-6 pb-8">
      <div>
        <h1 className="text-3xl font-medium tracking-tight">Novčanik</h1>
        <p className="text-base text-muted-foreground">Stanje, nadoplata i povijest plaćanja.</p>
      </div>
      <BalanceCard pattern />
      <PayPanel
        key={`${vendorId ?? "open"}-${autoScan ? "scan" : "idle"}-${order ? rawItems : "none"}-${bill?.orderId ?? "none"}`}
        vendorId={vendorId}
        autoScan={autoScan}
        order={order}
        bill={bill}
      />
    </div>
  );
}
