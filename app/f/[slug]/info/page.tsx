import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFestival } from "@/data";
import { FestivalSection } from "@/components/festival-section";
import { formatDateRange } from "@/lib/format";
import { dressCode } from "@/data/info";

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
      <p className="text-base">
        {formatDateRange(festival.dateFrom, festival.dateTo)} · {festival.location}
      </p>
      {festival.slug === "mladifest" ? (
        <section className="rounded-2xl bg-muted px-4 py-4">
          <h2 className="text-base font-semibold">Odjeća</h2>
          <p className="mt-1 text-base text-muted-foreground">{dressCode.hr}</p>
        </section>
      ) : null}
    </FestivalSection>
  );
}
