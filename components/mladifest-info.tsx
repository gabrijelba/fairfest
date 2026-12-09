"use client";

import { dressCode } from "@/data/info";
import { LanguageSwitch, useFestivalLang } from "@/components/festival-lang";

export function MladifestInfo({ when, where }: { when: string; where: string }) {
  const { lang, setLang } = useFestivalLang();

  return (
    <>
      <LanguageSwitch lang={lang} onChange={setLang} />
      <p className="text-base">
        {when} · {where}
      </p>
      <section className="rounded-2xl bg-muted px-4 py-4">
        <h2 className="text-base font-medium">Odjeća</h2>
        <p className="mt-1 text-base text-muted-foreground">{dressCode[lang]}</p>
      </section>
    </>
  );
}
