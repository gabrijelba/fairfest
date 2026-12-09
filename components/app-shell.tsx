"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { MotionConfig } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActiveAccount } from "thirdweb/react";
import { BottomNav, showsBottomNav } from "@/components/bottom-nav";
import { DemoBanner, DemoPanel, flushQueue } from "@/components/demo-panel";
import { ThemeToggle } from "@/components/theme-toggle";
import { useWallet } from "@/components/wallet-provider";
import { readOffline, readQueue, serverOffline, subscribeDemo } from "@/lib/demo-panel";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const showNav = showsBottomNav(pathname);
  const tablet = pathname.startsWith("/vendor");
  const [demoOpen, setDemoOpen] = useState(false);
  const holdTimer = useRef<number | null>(null);
  const suppressClick = useRef(false);

  function clearHold() {
    if (holdTimer.current != null) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cn(
          "mx-auto flex min-h-dvh w-full flex-col bg-background",
          tablet ? "max-w-none" : "max-w-md",
        )}
      >
        <div
          className={cn(
            "flex flex-1 flex-col pt-[env(safe-area-inset-top)]",
            showNav && "pb-[calc(4.75rem+env(safe-area-inset-bottom))]",
          )}
        >
          {showNav ? (
            <header className="flex items-center justify-between gap-3 px-4 pt-5">
              <Link
                href="/"
                draggable={false}
                onDragStart={(event) => event.preventDefault()}
                onContextMenu={(event) => event.preventDefault()}
                onPointerDown={(event) => {
                  if (event.button !== 0) return;
                  suppressClick.current = false;
                  clearHold();
                  holdTimer.current = window.setTimeout(() => {
                    suppressClick.current = true;
                    setDemoOpen(true);
                  }, 700);
                }}
                onPointerUp={clearHold}
                onPointerCancel={clearHold}
                onPointerLeave={clearHold}
                onClick={(event) => {
                  if (!suppressClick.current) return;
                  event.preventDefault();
                  suppressClick.current = false;
                }}
                aria-label="FairFest"
                className="inline-flex w-fit touch-manipulation select-none focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
                style={{ WebkitTouchCallout: "none", userSelect: "none" }}
              >
                <img
                  src="/brand/logo-horizontal-orange.svg"
                  alt="FairFest"
                  draggable={false}
                  className="h-[24px] w-auto select-none"
                  style={{ WebkitTouchCallout: "none", userSelect: "none" }}
                />
              </Link>
              <ThemeToggle />
            </header>
          ) : null}
          <DemoBanner />
          <OfflineQueueSync />
          <DemoPanel open={demoOpen} onOpenChange={setDemoOpen} />
          {children}
        </div>
        {showNav ? <BottomNav /> : null}
      </div>
    </MotionConfig>
  );
}

function OfflineQueueSync() {
  const wallet = useWallet();
  const account = useActiveAccount();
  const offline = useSyncExternalStore(subscribeDemo, readOffline, serverOffline);
  const actions = useRef(wallet);
  const accountRef = useRef(account);
  actions.current = wallet;
  accountRef.current = account;

  useEffect(() => {
    if (!wallet.booted || wallet.restoring || offline) return;
    if (wallet.status === "logged-out" && accountRef.current) return;
    if (readQueue().length === 0) return;
    const current = actions.current;
    void flushQueue({
      status: current.status,
      account: accountRef.current,
      deductDemo: current.deductDemo,
      refreshBalance: current.refreshBalance,
    });
  }, [account?.address, offline, wallet.booted, wallet.restoring, wallet.status]);

  return null;
}
