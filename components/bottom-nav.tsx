"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Ticket, User, Wallet } from "@/components/icons";
import { cn } from "@/lib/utils";

const items = [
  {
    href: "/",
    label: "Početna",
    icon: Home,
    isActive: (pathname: string) => pathname === "/" || pathname.startsWith("/f/"),
  },
  {
    href: "/wallet",
    label: "Novčanik",
    icon: Wallet,
    isActive: (pathname: string) => pathname.startsWith("/wallet"),
  },
  {
    href: "/tickets",
    label: "Ulaznice",
    icon: Ticket,
    isActive: (pathname: string) => pathname.startsWith("/tickets"),
  },
  {
    href: "/profile",
    label: "Profil",
    icon: User,
    isActive: (pathname: string) => pathname.startsWith("/profile"),
  },
] as const;

/** Gate, vendor tablet and organizer screens stay full-bleed. */
export function showsBottomNav(pathname: string) {
  return (
    !pathname.startsWith("/vendor") &&
    !pathname.startsWith("/scan") &&
    !pathname.startsWith("/admin")
  );
}

export function BottomNav() {
  const pathname = usePathname();
  if (!showsBottomNav(pathname)) return null;

  return (
    <nav
      aria-label="Glavna navigacija"
      className="fixed bottom-0 left-1/2 z-40 w-full max-w-md -translate-x-1/2 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
    >
      <ul className="grid grid-cols-4">
        {items.map((item) => {
          const active = item.isActive(pathname);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-16 touch-manipulation flex-col items-center justify-center gap-1 text-xs font-medium focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <Icon className="size-6" strokeWidth={active ? 2.5 : 2} aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
