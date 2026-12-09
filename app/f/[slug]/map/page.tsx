import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFestival, getProgram, getVendors, isDemoToday } from "@/data";
import { FestivalSection } from "@/components/festival-section";
import { VenueMap } from "@/components/venue-map";
import { formatClock } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const festival = getFestival(slug);
  return { title: festival ? `Karta · ${festival.name}` : "Nema te stranice" };
}

export default async function MapPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ stall?: string | string[] }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const festival = getFestival(slug);
  if (!festival) notFound();

  const stalls = getVendors(festival.slug);
  if (!festival.modules.includes("map") || stalls.length === 0) {
    return (
      <FestivalSection slug={festival.slug} name={festival.name} title="Karta">
        <p className="text-base text-muted-foreground">Ovaj festival nema kartu.</p>
      </FestivalSection>
    );
  }

  const rawStall = Array.isArray(query.stall) ? query.stall[0] : query.stall;
  const stallId = Number(rawStall);
  const initialStallId = stalls.some((vendor) => vendor.id === stallId) ? stallId : null;

  const tonight = getProgram(festival.slug).filter((item) => isDemoToday(item.start)).at(-1);
  const headliner = tonight ? `${tonight.title.hr} u ${formatClock(tonight.start)}` : null;

  return (
    // Full bleed: the negative margin lets the map run under the floating bottom bar.
    <div className="relative mt-3 -mb-[var(--nav-space)] flex-1 overflow-hidden">
      <h1 className="sr-only">Karta · {festival.name}</h1>
      <Suspense fallback={<div className="absolute inset-0 bg-map-land" />}>
        <VenueMap
          slug={festival.slug}
          vendors={stalls}
          place={festival.location}
          headliner={headliner}
          initialStallId={initialStallId}
        />
      </Suspense>
    </div>
  );
}
