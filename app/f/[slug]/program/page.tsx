import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFestival, getProgram } from "@/data";
import { FestivalSection } from "@/components/festival-section";
import { ProgramSchedule } from "@/components/program-schedule";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const festival = getFestival(slug);
  return { title: festival ? `Program · ${festival.name}` : "Nema te stranice" };
}

export default async function ProgramPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const festival = getFestival(slug);
  if (!festival) notFound();
  const items = getProgram(festival.slug);

  return (
    <FestivalSection slug={festival.slug} name={festival.name} title="Program">
      <ProgramSchedule
        slug={festival.slug}
        items={items}
        multilingual={festival.modules.includes("multilingual")}
      />
    </FestivalSection>
  );
}
