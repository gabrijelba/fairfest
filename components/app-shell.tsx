"use client";

import { MotionConfig } from "framer-motion";
import { usePathname } from "next/navigation";
import { BottomNav, showsBottomNav } from "@/components/bottom-nav";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const showNav = showsBottomNav(pathname);

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-background">
        <div
          className={cn(
            "flex flex-1 flex-col pt-[env(safe-area-inset-top)]",
            showNav && "pb-[calc(4.75rem+env(safe-area-inset-bottom))]",
          )}
        >
          {children}
        </div>
        {showNav ? <BottomNav /> : null}
      </div>
    </MotionConfig>
  );
}
