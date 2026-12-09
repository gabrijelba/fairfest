"use client";

import { useDeferredValue, useEffect, useId, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FfDrink, FfFood, FfProgram, FfSearch, MapPin, XIcon } from "@/components/icons";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { QUERY_MAX, searchAll, type SearchKind, type SearchResult } from "@/lib/search";
import { cn } from "@/lib/utils";

const groups: { kind: SearchKind; label: string }[] = [
  { kind: "festival", label: "Festivali" },
  { kind: "vendor", label: "Kućice i jelovnik" },
  { kind: "program", label: "Program" },
];

const focusRing = "focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring";

/** Magnifier button for the header plus the sheet it opens. */
export function SearchButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Pretraži"
        aria-haspopup="dialog"
        className={cn(
          "-my-2.5 flex size-11 shrink-0 touch-manipulation items-center justify-center rounded-full text-foreground hover:bg-muted",
          focusRing,
          className,
        )}
      >
        <FfSearch size={22} aria-hidden />
      </button>
      <SearchSheet open={open} onOpenChange={setOpen} />
    </>
  );
}

function SearchSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const pathname = usePathname();
  const inputId = useId();
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const results = searchAll(deferred);
  const total = results.festival.length + results.vendor.length + results.program.length;
  const searching = deferred.trim().length >= 2;

  // Close after any navigation, including a result link.
  useEffect(() => {
    onOpenChange(false);
  }, [pathname, onOpenChange]);

  function handleOpenChange(next: boolean) {
    if (!next) setQuery("");
    onOpenChange(next);
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        side="top"
        showCloseButton={false}
        className="max-h-[85dvh] gap-3 overflow-y-auto rounded-b-3xl pt-[max(1rem,env(safe-area-inset-top))] pb-4"
        style={{ left: "50%", right: "auto", width: "min(100%, 28rem)", translate: "-50% 0" }}
        onOpenAutoFocus={(event) => {
          // Focus the field ourselves so the phone keyboard opens right away.
          event.preventDefault();
          document.getElementById(inputId)?.focus();
        }}
      >
        <SheetHeader className="sr-only">
          <SheetTitle>Pretraga</SheetTitle>
          <SheetDescription>Pretraži festivale, kućice, jelovnik i program.</SheetDescription>
        </SheetHeader>

        <form
          role="search"
          onSubmit={(event) => event.preventDefault()}
          className="flex items-center gap-2 px-4"
        >
          <div className="relative min-w-0 flex-1">
            <FfSearch
              size={20}
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground"
            />
            <input
              id={inputId}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              maxLength={QUERY_MAX}
              placeholder="Festival, kućica ili jelo"
              aria-label="Pretraži"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="search"
              className="h-12 w-full min-w-0 rounded-2xl border border-input bg-background pr-11 pl-11 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  document.getElementById(inputId)?.focus();
                }}
                aria-label="Očisti pretragu"
                className={cn(
                  "absolute top-1/2 right-1 flex size-10 -translate-y-1/2 touch-manipulation items-center justify-center rounded-full text-muted-foreground",
                  focusRing,
                )}
              >
                <XIcon className="size-5" aria-hidden />
              </button>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => handleOpenChange(false)}
            className={cn("h-12 shrink-0 touch-manipulation rounded-xl px-2 text-base font-medium text-primary", focusRing)}
          >
            Zatvori
          </button>
        </form>

        <div className="flex flex-col gap-4 px-4" aria-live="polite">
          {!searching ? (
            <p className="py-6 text-center text-base text-muted-foreground">
              Upiši barem 2 slova. Traži se i bez č, ć, š, ž i đ.
            </p>
          ) : total === 0 ? (
            <p className="py-6 text-center text-base text-muted-foreground">
              Nema rezultata za „{deferred.trim()}“.
            </p>
          ) : (
            groups.map(({ kind, label }) =>
              results[kind].length > 0 ? (
                <section key={kind} aria-label={label}>
                  <h2 className="mb-1.5 text-sm font-medium text-muted-foreground">{label}</h2>
                  <ul className="flex flex-col gap-1">
                    {results[kind].map((result) => (
                      <li key={result.id}>
                        <ResultRow result={result} />
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null,
            )
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function ResultRow({ result }: { result: SearchResult }) {
  const Icon = result.kind === "festival" ? MapPin : result.kind === "program" ? FfProgram : result.subtitle.startsWith("Piće") ? FfDrink : FfFood;
  return (
    <Link
      href={result.href}
      className={cn(
        "flex min-h-14 touch-manipulation items-center gap-3 rounded-2xl bg-muted px-3 py-2.5 active:bg-secondary",
        focusRing,
      )}
    >
      <Icon size={22} aria-hidden className="shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-medium">{result.title}</span>
        <span className="block truncate text-sm text-muted-foreground">{result.subtitle}</span>
      </span>
    </Link>
  );
}
