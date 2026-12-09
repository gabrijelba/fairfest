import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CalendarDays,
  ChevronLeft,
  FfDrink,
  FfFood,
  FfInfo,
  FfMap,
  FfSponsor,
  FfTicket,
  Heart,
  MapPin,
  type AppIcon,
} from "@/components/icons";
import { ProgramSchedule } from "@/components/program-schedule";
import { getFestival, getProgram, getVendors, isDemoToday } from "@/data";
import { getFestivalTheme } from "@/data/festival-themes";
import type { Vendor } from "@/data/types";
import { formatDateRange, formatFestivalTiming, formatKM } from "@/lib/format";
import { cn } from "@/lib/utils";

const focusRing = "focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring";

const categoryIcon: Record<Vendor["category"], AppIcon> = {
  food: FfFood,
  drink: FfDrink,
  merch: Heart,
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const festival = getFestival(slug);
  return { title: festival?.name ?? "Nema te stranice" };
}

function Section({
  title,
  href,
  linkLabel,
  children,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[19px] leading-tight font-medium tracking-[-0.03em]">{title}</h2>
        {href && linkLabel ? (
          <Link
            href={href}
            className={cn(
              "flex min-h-12 touch-manipulation items-center text-base font-medium text-primary",
              focusRing,
            )}
          >
            {linkLabel}
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export default async function FestivalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const festival = getFestival(slug);
  if (!festival) notFound();
  const theme = getFestivalTheme(festival.slug);
  const has = (module: (typeof festival.modules)[number]) => festival.modules.includes(module);

  const types = has("tickets") ? (festival.ticketTypes ?? []) : [];
  const cheapestTicket = types.length > 0 ? Math.min(...types.map((type) => type.priceKM)) : null;

  const allProgram = has("program") ? getProgram(festival.slug) : [];
  const todayProgram = allProgram.filter((item) => isDemoToday(item.start));
  const programToday = festival.status === "now" && todayProgram.length > 0;
  const programItems = (programToday ? todayProgram : allProgram).slice(0, 3);

  const vendors = has("vendors") ? getVendors(festival.slug) : [];
  const stallLink = (id: number) => (has("map") ? `/f/${festival.slug}/map?stall=${id}` : null);

  const mainButton =
    cheapestTicket !== null
      ? { href: `/tickets#kupi-${festival.slug}`, icon: FfTicket, label: `Ulaznice od ${formatKM(cheapestTicket)}` }
      : has("map")
        ? { href: `/f/${festival.slug}/map`, icon: FfMap, label: "Otvori kartu" }
        : has("program")
          ? { href: `/f/${festival.slug}/program`, icon: CalendarDays, label: "Pogledaj program" }
          : null;
  const MainIcon = mainButton?.icon;

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="flex-1">
        <div className="relative h-80">
          <div
            aria-hidden
            className="absolute inset-0 bg-cover"
            style={{
              backgroundImage: `url(${festival.heroImage})`,
              backgroundPosition: festival.heroFocus ?? "50% 50%",
              backgroundColor: theme?.bg,
            }}
          />
          <Link
            href="/"
            className={cn(
              "absolute top-5 left-4 flex size-12 touch-manipulation items-center justify-center rounded-full bg-white text-[#0a0a0a] shadow-sm",
              focusRing,
            )}
          >
            <ChevronLeft className="size-6" aria-hidden />
            <span className="sr-only">Natrag</span>
          </Link>
          {theme?.logo ? (
            <span
              className="absolute bottom-10 left-4 inline-flex"
              style={{ backgroundColor: `${theme.bg}e6`, padding: "6px 10px", borderRadius: 10 }}
            >
              <img src={theme.logo} alt="" className="h-8 w-auto" />
            </span>
          ) : null}
        </div>

        <div className="relative -mt-7 flex flex-col gap-6 rounded-t-[28px] bg-background px-4 pt-5 pb-8">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex h-8 items-center rounded-full bg-primary px-3 text-sm font-medium text-primary-foreground">
                {formatFestivalTiming(festival.dateFrom, festival.dateTo)}
              </span>
              <span className="inline-flex h-8 items-center rounded-full border border-border bg-card px-3 text-sm font-medium">
                {festival.kind}
              </span>
            </div>
            <h1 className="text-[30px] leading-[1.1] font-medium tracking-[-0.03em] text-balance">{festival.name}</h1>
            <p className="text-base text-muted-foreground">{festival.description}</p>
            <div className="flex flex-col">
              <p className="flex min-h-12 items-center gap-3 text-base">
                <CalendarDays size={22} className="shrink-0" aria-hidden />
                {formatDateRange(festival.dateFrom, festival.dateTo)}
              </p>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(festival.location)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={cn("flex min-h-12 touch-manipulation items-center gap-3 text-base", focusRing)}
              >
                <MapPin size={22} className="shrink-0" aria-hidden />
                <span className="min-w-0">
                  {festival.location}
                  <span className="sr-only"> (otvara Google karte u novoj kartici)</span>
                </span>
              </a>
            </div>
          </div>

          {types.length > 0 ? (
            <Section title="Ulaznice" href={`/tickets#kupi-${festival.slug}`} linkLabel="Kupi">
              <ul className="flex flex-col divide-y divide-border rounded-2xl bg-card ring-1 ring-foreground/10">
                {types.map((type) => (
                  <li key={type.id} className="flex min-h-14 items-center justify-between gap-3 px-4 py-3">
                    <span className="min-w-0 text-base font-medium">{type.name}</span>
                    <span className="shrink-0 text-base font-medium whitespace-nowrap tabular-nums">
                      {formatKM(type.priceKM)}
                    </span>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}

          {programItems.length > 0 ? (
            <Section
              title={programToday ? "Danas na programu" : "Program"}
              href={`/f/${festival.slug}/program`}
              linkLabel="Cijeli program"
            >
              <ProgramSchedule
                compact
                slug={festival.slug}
                items={programItems}
                multilingual={has("multilingual")}
              />
            </Section>
          ) : null}

          {vendors.length > 0 ? (
            <Section
              title="Štandovi"
              href={has("map") ? `/f/${festival.slug}/map` : undefined}
              linkLabel={has("map") ? "Karta" : undefined}
            >
              <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
                {vendors.map((vendor) => {
                  const Icon = categoryIcon[vendor.category];
                  const cheapest = Math.min(...vendor.menu.map((item) => item.priceKM));
                  const href = stallLink(vendor.id);
                  const card = (
                    <>
                      <Icon size={22} className="text-primary" aria-hidden />
                      <span className="line-clamp-2 text-base leading-snug font-medium">{vendor.name}</span>
                      {Number.isFinite(cheapest) ? (
                        <span className="mt-auto text-sm text-muted-foreground tabular-nums">
                          od {formatKM(cheapest)}
                        </span>
                      ) : null}
                    </>
                  );
                  const cardClass =
                    "flex min-h-36 w-[168px] shrink-0 snap-start flex-col gap-2 rounded-2xl bg-card p-4 ring-1 ring-foreground/10";
                  return (
                    <li key={vendor.id}>
                      {href ? (
                        <Link href={href} className={cn(cardClass, "h-full touch-manipulation", focusRing)}>
                          {card}
                        </Link>
                      ) : (
                        <div className={cn(cardClass, "h-full")}>{card}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Section>
          ) : null}

          {has("info") ? (
            <Link
              href={`/f/${festival.slug}/info`}
              className={cn(
                "flex min-h-14 touch-manipulation items-center gap-3 rounded-2xl bg-card px-4 text-base font-medium ring-1 ring-foreground/10",
                focusRing,
              )}
            >
              <FfInfo size={22} className="shrink-0" aria-hidden />
              <span className="min-w-0 flex-1">
                {festival.slug === "mladifest" ? "Odijevanje i upute" : "Informacije"}
              </span>
              <ChevronLeft className="size-5 shrink-0 rotate-180 text-muted-foreground" aria-hidden />
            </Link>
          ) : null}

          {festival.sponsor ? (
            <div className="flex items-center gap-3 rounded-2xl bg-foreground px-4 py-4 text-background">
              <div
                aria-hidden
                className="size-12 shrink-0 rounded-xl bg-cover bg-center"
                style={{ backgroundImage: `url(${festival.sponsor.logo})` }}
              />
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sm font-medium">
                  <FfSponsor size={16} className="shrink-0" aria-hidden />
                  {festival.sponsor.name}
                </p>
                {festival.sponsor.offer ? (
                  <p className="text-base leading-snug font-medium">{festival.sponsor.offer}</p>
                ) : null}
              </div>
            </div>
          ) : null}

          <p className="flex items-center justify-center gap-1.5 font-sans text-[12px] font-normal text-navy">
            <img src="/brand/symbol-ink.svg" alt="" className="h-[16px] w-auto dark:hidden" />
            <img src="/brand/symbol-blush.svg" alt="" className="hidden h-[16px] w-auto dark:block" />
            Powered by FairFest
          </p>
        </div>
      </div>

      {mainButton && MainIcon ? (
        <div className="sticky bottom-0 z-30 border-t border-border bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Link
            href={mainButton.href}
            className={cn(
              "flex h-14 touch-manipulation items-center justify-center gap-2 rounded-2xl bg-primary text-lg font-medium text-primary-foreground",
              focusRing,
            )}
          >
            <MainIcon size={22} aria-hidden />
            {mainButton.label}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
