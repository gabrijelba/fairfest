import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFestival, getProgram } from "@/data";
import { FestivalSection } from "@/components/festival-section";
import { formatClock, formatDayLabel } from "@/lib/format";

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
      {items.length === 0 ? (
        <p className="text-base text-muted-foreground">Program još nije objavljen.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.start + item.title.hr} className="rounded-2xl bg-card px-4 py-4 ring-1 ring-foreground/10">
              <p className="text-sm font-semibold text-primary">{formatDayLabel(item.start)}</p>
              <h2 className="mt-1 text-lg font-semibold">{item.title.hr}</h2>
              <p className="text-sm text-muted-foreground">
                {formatClock(item.start)}–{formatClock(item.end)}
                {item.stage ? ` · ${item.stage}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </FestivalSection>
  );
}
