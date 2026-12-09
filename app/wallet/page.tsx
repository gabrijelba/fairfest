import type { Metadata } from "next";
import { BalanceCard } from "@/components/balance-card";
import { PayPanel } from "@/components/pay-panel";
import { getVendor } from "@/data";

export const metadata: Metadata = {
  title: "Novčanik",
};

export default async function WalletPage({
  searchParams,
}: {
  searchParams: Promise<{ vendor?: string | string[]; pay?: string | string[] }>;
}) {
  const query = await searchParams;
  const raw = Array.isArray(query.vendor) ? query.vendor[0] : query.vendor;
  const id = Number(raw);
  const vendorId = Number.isInteger(id) && getVendor(id) ? id : null;
  // The Plati button in the bottom bar links here with ?pay=scan and opens the scanner at once.
  const rawPay = Array.isArray(query.pay) ? query.pay[0] : query.pay;
  const autoScan = rawPay === "scan";

  return (
    <div className="flex flex-col gap-4 px-4 pt-6 pb-8">
      <div>
        <h1 className="text-3xl font-medium tracking-tight">Novčanik</h1>
        <p className="text-base text-muted-foreground">Stanje, nadoplata i povijest plaćanja.</p>
      </div>
      <BalanceCard pattern />
      <PayPanel key={`${vendorId ?? "open"}-${autoScan ? "scan" : "idle"}`} vendorId={vendorId} autoScan={autoScan} />
    </div>
  );
}
