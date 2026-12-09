import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFestival } from "@/data";
import { FestivalSection } from "@/components/festival-section";
import { MladifestInfo } from "@/components/mladifest-info";
import { formatDateRange } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const festival = getFestival(slug);
  return { title: festival ? `Info · ${festival.name}` : "Nema te stranice" };
}

export default async function InfoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const festival = getFestival(slug);
  if (!festival) notFound();

  return (
    <FestivalSection slug={festival.slug} name={festival.name} title="Info">
      {festival.slug === "mladifest" ? (
        <MladifestInfo
          when={formatDateRange(festival.dateFrom, festival.dateTo)}
          where={festival.location}
        />
      ) : (
        <p className="text-base">
          {formatDateRange(festival.dateFrom, festival.dateTo)} · {festival.location}
        </p>
      )}
    </FestivalSection>
  );
}
