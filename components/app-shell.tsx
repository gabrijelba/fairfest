"use client";

import { MotionConfig } from "framer-motion";
import { usePathname } from "next/navigation";
import { BottomNav, showsBottomNav } from "@/components/bottom-nav";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const showNav = showsBottomNav(pathname);
  const tablet = pathname.startsWith("/vendor");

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
            <header className="px-4 pt-5">
              <img src="/brand/logo-horizontal-orange.svg" alt="FairFest" className="h-[24px] w-auto" />
            </header>
          ) : null}
          {children}
        </div>
        {showNav ? <BottomNav /> : null}
      </div>
    </MotionConfig>
  );
}
