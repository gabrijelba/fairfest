import { festivals } from "@/data";
import { BalanceCard } from "@/components/balance-card";
import { HomeFestivals } from "@/components/home-festivals";

export default function HomePage() {
  return (
    <div className="flex flex-col gap-5 px-4 pt-5">
      <BalanceCard />
      <HomeFestivals festivals={festivals} />
    </div>
  );
}
