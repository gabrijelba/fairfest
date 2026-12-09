import type { ProgramItem } from "./types";

export const program: ProgramItem[] = [
  {
    festivalSlug: "siroki-food-fest",
    start: "2026-08-03T12:00",
    end: "2026-08-03T13:30",
    stage: "Glavna pozornica",
    title: { hr: "Kuharsko natjecanje" },
  },
  {
    festivalSlug: "siroki-food-fest",
    start: "2026-08-04T18:00",
    end: "2026-08-04T19:30",
    stage: "Glavna pozornica",
    title: { hr: "Koncert" },
  },
  {
    festivalSlug: "siroki-food-fest",
    start: "2026-08-05T20:00",
    end: "2026-08-05T22:00",
    stage: "Dvorište",
    title: { hr: "Večernji DJ" },
  },
  {
    festivalSlug: "moba-fest",
    start: "2026-08-21T17:00",
    end: "2026-08-21T18:00",
    stage: "Ulaz",
    title: { hr: "Otvaranje" },
  },
  {
    festivalSlug: "moba-fest",
    start: "2026-08-22T19:00",
    end: "2026-08-22T21:00",
    stage: "Glavna pozornica",
    title: { hr: "Koncert" },
  },
  {
    festivalSlug: "mladifest",
    start: "2026-08-02T10:00",
    end: "2026-08-02T11:30",
    stage: "Crkva",
    title: {
      hr: "Misa otvaranja",
      en: "Opening Mass",
      it: "Messa di apertura",
      de: "Eröffnungsmesse",
      pl: "Msza otwarcia",
    },
  },
  {
    festivalSlug: "mladifest",
    start: "2026-08-04T17:00",
    end: "2026-08-04T19:00",
    stage: "Glavna pozornica",
    title: {
      hr: "Koncert",
      en: "Concert",
      it: "Concerto",
      de: "Konzert",
      pl: "Koncert",
    },
  },
  {
    festivalSlug: "mladifest",
    start: "2026-08-04T21:00",
    end: "2026-08-04T22:30",
    stage: "Crkva",
    title: {
      hr: "Klanjanje",
      en: "Adoration",
      it: "Adorazione",
      de: "Anbetung",
      pl: "Adoracja",
    },
  },
];

export function getProgram(festivalSlug: string) {
  return program
    .filter((item) => item.festivalSlug === festivalSlug)
    .sort((a, b) => a.start.localeCompare(b.start));
}
