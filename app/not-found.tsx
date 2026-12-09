import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">Nema te stranice</h1>
      <p className="text-base text-muted-foreground">Provjeri adresu ili se vrati na početnu.</p>
      <Link
        href="/"
        className="inline-flex h-12 touch-manipulation items-center justify-center rounded-xl bg-primary px-5 text-base font-semibold text-primary-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
      >
        Početna
      </Link>
    </div>
  );
}
