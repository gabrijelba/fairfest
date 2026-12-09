import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, FfSponsor, MapPin } from "@/components/icons";
import { FestivalModules } from "@/components/festival-modules";
import { getFestival } from "@/data";
import { getFestivalTheme } from "@/data/festival-themes";
import { formatDateRange, formatFestivalTiming } from "@/lib/format";
import { cn } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const festival = getFestival(slug);
  return { title: festival?.name ?? "Nema te stranice" };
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

  return (
    <div className="flex flex-col">
      <div className="relative">
        <div
          aria-hidden
          className="h-56 bg-cover bg-center"
          style={{ backgroundImage: `url(${festival.heroImage})` }}
        />
        {theme ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
            style={{ background: `linear-gradient(to top, ${theme.bg}, transparent)` }}
          />
        ) : null}
        <Link
          href="/"
          className="absolute top-3 left-3 flex size-12 touch-manipulation items-center justify-center rounded-full bg-background/95 text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          <ChevronLeft className="size-6" aria-hidden />
          <span className="sr-only">Natrag</span>
        </Link>
      </div>
      <div className={cn("flex flex-col gap-5 px-4 py-5", theme && "pt-0")}>
        <header
          className={cn("flex flex-col gap-1", theme && "-mx-4 px-4 pt-4 pb-5")}
          style={theme ? { backgroundColor: theme.bg, color: theme.text } : undefined}
        >
          {theme?.logo ? (
            <span
              className="mb-2 inline-flex w-fit"
              style={{ backgroundColor: `${theme.bg}e6`, padding: "6px 10px", borderRadius: 10 }}
            >
              <img src={theme.logo} alt="" className="h-auto max-h-8 w-auto" />
            </span>
          ) : null}
          <p
            className={cn("text-sm font-medium", !theme && "text-primary")}
            style={theme ? { color: theme.accent } : undefined}
          >
            {formatFestivalTiming(festival.dateFrom, festival.dateTo)}
          </p>
          <h1 className="text-3xl font-medium tracking-tight text-balance">{festival.name}</h1>
          <p className={cn("text-base", !theme && "text-foreground")} style={theme ? { color: theme.accent } : undefined}>
            {formatDateRange(festival.dateFrom, festival.dateTo)}
          </p>
          <p className={cn("flex items-center gap-1.5 text-base", !theme && "text-muted-foreground")}>
            <MapPin className="size-4 shrink-0" aria-hidden />
            {festival.location}
          </p>
        </header>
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
        <FestivalModules festival={festival} />
        <p className="flex items-center justify-center gap-1.5 font-sans text-[12px] font-normal text-navy">
          <img src="/brand/symbol-ink.svg" alt="" className="h-[16px] w-auto dark:hidden" />
          <img src="/brand/symbol-blush.svg" alt="" className="hidden h-[16px] w-auto dark:block" />
          Powered by FairFest
        </p>
      </div>
    </div>
  );
}
