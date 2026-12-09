import Link from "next/link";
import type { Festival } from "@/data/types";
import { formatDateRange, formatFestivalTiming } from "@/lib/format";
import { cn } from "@/lib/utils";

export function FestivalCard({ festival }: { festival: Festival }) {
  const live = festival.status === "now";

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
          <span
            className={cn(
              "absolute top-3 left-3 rounded-full px-3 py-1 text-sm font-semibold",
              live
                ? "bg-primary text-primary-foreground"
                : "bg-foreground text-background",
            )}
          >
            {formatFestivalTiming(festival.dateFrom, festival.dateTo)}
          </span>
        </div>
        <div className="flex flex-col gap-1 px-4 py-4">
          <h2 className="text-lg font-semibold tracking-tight">{festival.name}</h2>
          <p className="text-sm text-muted-foreground">
            {formatDateRange(festival.dateFrom, festival.dateTo)} · {festival.location}
          </p>
        </div>
      </Link>
    </li>
  );
}
