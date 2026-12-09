import Link from "next/link";
import { getFestivalTheme } from "@/data/festival-themes";
import type { Festival } from "@/data/types";
import { formatDateRange, formatFestivalTiming } from "@/lib/format";
import { cn } from "@/lib/utils";

export function FestivalCard({ festival }: { festival: Festival }) {
  const live = festival.status === "now";
  const theme = getFestivalTheme(festival.slug);

  return (
    <li>
      <Link
        href={`/f/${festival.slug}`}
        className="flex touch-manipulation flex-col overflow-hidden rounded-2xl bg-card text-card-foreground ring-1 ring-foreground/10 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
      >
        <div className="relative">
          <div
            aria-hidden
            className="h-40 bg-cover bg-center"
            style={{ backgroundImage: `url(${festival.heroImage})` }}
          />
          {theme?.logo ? (
            <span
              className="absolute top-3 left-3 inline-flex"
              style={{ backgroundColor: `${theme.bg}e6`, padding: "6px 10px", borderRadius: 10 }}
            >
              <img src={theme.logo} alt="" className="h-auto max-h-[22px] w-auto" />
            </span>
          ) : null}
          {theme ? (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
              style={{ background: `linear-gradient(to top, ${theme.bg}, transparent)` }}
            />
          ) : null}
          <span
            className={cn(
              "absolute top-3 rounded-full px-3 py-1 text-sm font-medium",
              theme?.logo ? "right-3" : "left-3",
              live ? "bg-primary text-primary-foreground" : "bg-foreground text-background",
            )}
          >
            {formatFestivalTiming(festival.dateFrom, festival.dateTo)}
          </span>
        </div>
        <div className="flex flex-col gap-1 px-4 py-4" style={theme ? { backgroundColor: theme.bg } : undefined}>
          <h2 className="text-lg font-medium tracking-tight" style={theme ? { color: theme.text } : undefined}>
            {festival.name}
          </h2>
          <p className={cn("text-sm", !theme && "text-muted-foreground")} style={theme ? { color: theme.accent } : undefined}>
            {formatDateRange(festival.dateFrom, festival.dateTo)} · {festival.location}
          </p>
        </div>
      </Link>
    </li>
  );
}
