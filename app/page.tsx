import { festivals } from "@/data";
import { BalanceCard } from "@/components/balance-card";
import { HomeFestivals } from "@/components/home-festivals";
import { HomeGreeting } from "@/components/home-greeting";

export default function HomePage() {
  return (
    <div className="flex flex-col gap-4 px-4 pt-4">
      <HomeGreeting />
      <BalanceCard compact />
      <HomeFestivals festivals={festivals} />
    </div>
  );
}
