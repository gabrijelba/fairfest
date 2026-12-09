"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { FfQrScan, Home, Ticket, User, Wallet } from "@/components/icons";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: typeof Home;
  isActive: (pathname: string) => boolean;
};

const before: NavItem[] = [
  {
    href: "/",
    label: "Početna",
    icon: Home,
    isActive: (pathname) => pathname === "/" || pathname.startsWith("/f/"),
  },
  {
    href: "/wallet",
    label: "Novčanik",
    icon: Wallet,
    isActive: (pathname) => pathname.startsWith("/wallet"),
  },
];

const after: NavItem[] = [
  {
    href: "/tickets",
    label: "Ulaznice",
    icon: Ticket,
    isActive: (pathname) => pathname.startsWith("/tickets"),
  },
  {
    href: "/profile",
    label: "Profil",
    icon: User,
    isActive: (pathname) => pathname.startsWith("/profile"),
  },
];

/** The festival page has its own main button at the bottom instead of the bar. */
const FESTIVAL_HUB = /^\/f\/[^/]+$/;

/** Gate, vendor tablet and organizer screens stay full-bleed. */
export function showsBottomNav(pathname: string) {
  return (
    !pathname.startsWith("/vendor") &&
    !pathname.startsWith("/scan") &&
    !pathname.startsWith("/admin") &&
    !FESTIVAL_HUB.test(pathname)
  );
}

/** Mladifest has no payments, so its pages get four equal columns and no Plati button. */
function hasPayButton(pathname: string) {
  return !/^\/f\/mladifest(\/|$)/.test(pathname);
}

export function BottomNav() {
  const pathname = usePathname();
  if (!showsBottomNav(pathname)) return null;
  const pay = hasPayButton(pathname);

  return (
    <nav
      aria-label="Glavna navigacija"
      className="ff-nav fixed left-1/2 z-40 w-full max-w-md -translate-x-1/2 px-3"
      style={{ bottom: "max(14px, env(safe-area-inset-bottom))" }}
    >
      <div className="relative">
        <ul className={cn("ff-nav-bar grid h-16 rounded-[28px] bg-card", pay ? "grid-cols-5" : "ff-nav-flat grid-cols-4")}>
          {before.map((item) => (
            <NavLink key={item.href} item={item} pathname={pathname} />
          ))}
          {pay ? (
            <li role="presentation" className="flex h-16 items-end justify-center pb-1.5">
              <span className="text-xs leading-[14px] font-medium text-foreground">Plati</span>
            </li>
          ) : null}
          {after.map((item) => (
            <NavLink key={item.href} item={item} pathname={pathname} />
          ))}
        </ul>
        {pay ? (
          <motion.div className="absolute -top-6 left-1/2 -translate-x-1/2" whileTap={{ scale: 0.94 }}>
            <Link
              href="/wallet?pay=scan"
              aria-label="Plati"
              className="flex size-[60px] touch-manipulation items-center justify-center rounded-full bg-primary text-primary-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
            >
              <FfQrScan size={28} aria-hidden />
            </Link>
          </motion.div>
        ) : null}
      </div>
    </nav>
  );
}

function NavLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const active = item.isActive(pathname);
  const Icon = item.icon;
  return (
    <li>
      <Link
        href={item.href}
        aria-label={item.label}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-16 w-full touch-manipulation flex-col items-center justify-center gap-0.5 rounded-[28px] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset",
          active ? "text-foreground" : "text-muted-foreground",
        )}
      >
        <Icon className="size-6" strokeWidth={active ? 2.5 : 2} aria-hidden />
        {/* The label is always laid out, so the icons never move; only its opacity changes. */}
        <span
          aria-hidden
          className={cn(
            "text-xs leading-[14px] font-medium transition-opacity duration-150 motion-reduce:transition-none",
            active ? "opacity-100" : "opacity-0",
          )}
        >
          {item.label}
        </span>
      </Link>
    </li>
  );
}
