import type { Metadata } from "next";
import { BalanceCard } from "@/components/balance-card";

export const metadata: Metadata = {
  title: "Novčanik",
};

export default function WalletPage() {
  return (
    <div className="flex flex-col gap-4 px-4 pt-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Novčanik</h1>
        <p className="text-base text-muted-foreground">Stanje, nadoplata i povijest plaćanja.</p>
      </div>
      <BalanceCard />
    </div>
  );
}
