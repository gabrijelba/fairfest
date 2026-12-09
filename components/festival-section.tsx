import Link from "next/link";
import { ChevronLeft } from "@/components/icons";

export function FestivalSection({
  slug,
  name,
  title,
  children,
}: {
  slug: string;
  name: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 px-4 pt-4">
      <Link
        href={`/f/${slug}`}
        className="inline-flex min-h-12 w-fit touch-manipulation items-center gap-1 text-sm font-semibold focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
      >
        <ChevronLeft className="size-5" aria-hidden />
        Natrag
      </Link>
      <header className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-primary">{name}</p>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      </header>
      {children}
    </div>
  );
}
