import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFestival, getProgram } from "@/data";
import { FestivalSection } from "@/components/festival-section";
import { Pattern } from "@/components/pattern";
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
      {/* Ritam pattern behind the list, edge to edge below the title. */}
      <div className="relative -mx-4 min-h-[60vh] overflow-hidden px-4 pb-8">
        <Pattern name="ritam" />
        <div className="relative">
          <ProgramSchedule
            slug={festival.slug}
            items={items}
            multilingual={festival.modules.includes("multilingual")}
          />
        </div>
      </div>
    </FestivalSection>
  );
}
