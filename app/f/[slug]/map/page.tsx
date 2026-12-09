import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "@/components/icons";
import { getFestival, getVendors } from "@/data";
import { FestivalSection } from "@/components/festival-section";
import { VenueMap } from "@/components/venue-map";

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

  return (
    <div className="flex h-[calc(100dvh-4.75rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex-col overflow-hidden">
      <div className="flex shrink-0 items-center gap-1 px-2 pt-2">
        <Link
          href={`/f/${festival.slug}`}
          className="flex size-12 touch-manipulation items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          <ChevronLeft className="size-6" aria-hidden />
          <span className="sr-only">Natrag</span>
        </Link>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-primary">{festival.name}</p>
          <h1 className="text-xl font-semibold tracking-tight">Karta</h1>
        </div>
      </div>
      <Suspense fallback={<p className="px-4 py-6 text-base text-muted-foreground">Učitavam kartu…</p>}>
        <VenueMap
          slug={festival.slug}
          vendors={stalls}
          place={festival.location}
          initialStallId={initialStallId}
        />
      </Suspense>
    </div>
  );
}
