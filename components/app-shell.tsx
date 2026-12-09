"use client";

import { useRef, useState } from "react";
import { MotionConfig } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BottomNav, showsBottomNav } from "@/components/bottom-nav";
import { DemoBanner, DemoPanel } from "@/components/demo-panel";
import { Pattern } from "@/components/pattern";
import { SearchButton } from "@/components/search-sheet";
import { ThemeToggle } from "@/components/theme-toggle";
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
        {/* Home page pattern. Lives here, outside the page's motion wrapper, so it stays put while
            scrolling. It ends above the bottom nav, and the content below is `relative` so it paints on top. */}
        {pathname === "/" && showNav ? (
          <div
            aria-hidden
            className="pointer-events-none fixed top-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-1/2 w-full max-w-md -translate-x-1/2"
          >
            <Pattern name="znak" soft />
          </div>
        ) : null}
        <div
          className={cn(
            "relative flex flex-1 flex-col pt-[env(safe-area-inset-top)]",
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
              <div className="flex items-center gap-0.5">
                <SearchButton />
                <ThemeToggle />
              </div>
            </header>
          ) : null}
          <DemoBanner />
          <DemoPanel open={demoOpen} onOpenChange={setDemoOpen} />
          {children}
        </div>
        {showNav ? <BottomNav /> : null}
      </div>
    </MotionConfig>
  );
}
