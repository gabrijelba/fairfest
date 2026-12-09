import Link from "next/link";
import { CalendarDays, Info, Map, Ticket, type AppIcon } from "@/components/icons";
import type { Festival, Module } from "@/data/types";

const moduleLinks: Partial<
  Record<Module, { label: string; icon: AppIcon; href: (slug: string) => string }>
> = {
  map: { label: "Karta", icon: Map, href: (slug) => `/f/${slug}/map` },
  program: { label: "Program", icon: CalendarDays, href: (slug) => `/f/${slug}/program` },
  info: { label: "Info", icon: Info, href: (slug) => `/f/${slug}/info` },
  tickets: { label: "Ulaznice", icon: Ticket, href: () => "/tickets" },
};

export function FestivalModules({ festival }: { festival: Festival }) {
  const tabs = festival.modules.flatMap((module) => {
    const link = moduleLinks[module];
    return link ? [{ module, ...link }] : [];
  });

  if (tabs.length === 0) return null;

  return (
    <nav aria-label="Sadržaj festivala" className="grid grid-cols-2 gap-2">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        return (
          <Link
            key={tab.module}
            href={tab.href(festival.slug)}
            className="flex min-h-14 touch-manipulation items-center justify-center gap-2 rounded-2xl bg-muted px-3 text-base font-semibold focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
          >
            <Icon className="size-5" aria-hidden />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
