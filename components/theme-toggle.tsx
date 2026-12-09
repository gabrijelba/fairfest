"use client";

import { useTheme } from "next-themes";
import { Moon, Sun } from "@/components/icons";
import { cn } from "@/lib/utils";

/**
 * Light / dark switch for the header. Icons and labels swap with the `dark:` variant,
 * so the server HTML matches the client before next-themes knows the saved theme.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className={cn(
        "-my-2.5 -mr-1.5 flex size-11 shrink-0 touch-manipulation items-center justify-center rounded-full text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring",
        className,
      )}
    >
      <Moon size={22} className="dark:hidden" aria-hidden />
      <Sun size={22} className="hidden dark:block" aria-hidden />
      <span className="sr-only dark:hidden">Uključi tamni način</span>
      <span className="sr-only hidden dark:inline">Uključi svijetli način</span>
    </button>
  );
}
