"use client";

import { useSyncExternalStore } from "react";
import { useWallet } from "@/components/wallet-provider";
import { readProfile, serverProfile, subscribeProfiles } from "@/lib/profile";

function greetingFor(hour: number) {
  if (hour < 12) return "Dobro jutro";
  if (hour < 18) return "Dobar dan";
  return "Dobra večer";
}

// The time never needs to push updates: it is read once per render on the client.
function subscribeNever() {
  return () => {};
}

/**
 * Greeting above the balance. The time of day is read on the client only (the server
 * snapshot is null), so server and client markup match, and the box keeps its height.
 */
export function HomeGreeting() {
  const wallet = useWallet();
  const greeting = useSyncExternalStore(
    subscribeNever,
    () => greetingFor(new Date().getHours()),
    () => null,
  );
  const profile = useSyncExternalStore(subscribeProfiles, () => readProfile(wallet.address), serverProfile);
  const firstName = profile?.name.trim().split(/\s+/)[0] ?? "";

  return (
    <div className="min-h-[3.25rem]">
      {greeting && firstName ? (
        <>
          <p className="text-[15px] text-muted-foreground">{greeting},</p>
          <h1 className="text-[30px] leading-[1.1] font-medium tracking-[-0.03em]">{firstName}</h1>
        </>
      ) : greeting ? (
        <h1 className="text-[30px] leading-[1.1] font-medium tracking-[-0.03em]">{greeting}</h1>
      ) : null}
    </div>
  );
}
