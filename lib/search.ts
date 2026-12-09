import { festivals, getFestival, program, vendors } from "@/data";
import { formatClock, formatDayLabel } from "@/lib/format";

export type SearchKind = "festival" | "vendor" | "program";

export type SearchResult = {
  /** Unique within one result list. */
  id: string;
  kind: SearchKind;
  title: string;
  subtitle: string;
  href: string;
  /** Lower is better. Used for ordering only. */
  score: number;
};

export const QUERY_MAX = 60;
export const RESULTS_PER_KIND = 5;

const categoryLabel = { food: "Hrana", drink: "Piće", merch: "Suveniri" } as const;

/** Lowercase and strip diacritics so "siroki" finds "Široki" and "dakovo" finds "Đakovo". */
export function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

type Doc = { id: string; kind: SearchKind; title: string; subtitle: string; href: string; name: string; rest: string };

let index: Doc[] | null = null;

/** Built once on first search. Data is static, so it never goes stale. */
function buildIndex(): Doc[] {
  const docs: Doc[] = [];

  for (const festival of festivals) {
    docs.push({
      id: `f:${festival.slug}`,
      kind: "festival",
      title: festival.name,
      subtitle: festival.location,
      href: `/f/${festival.slug}`,
      name: normalize(festival.name),
      rest: normalize(festival.location),
    });
  }

  for (const vendor of vendors) {
    const festival = getFestival(vendor.festivalSlug);
    if (!festival) continue;
    const hasMap = festival.modules.includes("map");
    docs.push({
      id: `v:${vendor.id}`,
      kind: "vendor",
      title: vendor.name,
      subtitle: `${categoryLabel[vendor.category]} · ${festival.name}`,
      href: hasMap ? `/f/${festival.slug}/map?stall=${vendor.id}` : `/f/${festival.slug}`,
      name: normalize(vendor.name),
      // Menu items too, so "burger" or "pizza" finds the right stall.
      rest: normalize([categoryLabel[vendor.category], ...vendor.menu.map((item) => item.name)].join(" ")),
    });
  }

  program.forEach((item, position) => {
    const festival = getFestival(item.festivalSlug);
    if (!festival) return;
    const title = item.title.hr ?? Object.values(item.title)[0] ?? "";
    if (!title) return;
    docs.push({
      id: `p:${position}`,
      kind: "program",
      title,
      subtitle: [festival.name, `${formatDayLabel(item.start)} ${formatClock(item.start)}`, item.stage].filter(Boolean).join(" · "),
      href: festival.modules.includes("program") ? `/f/${festival.slug}/program` : `/f/${festival.slug}`,
      name: normalize(title),
      rest: normalize(item.stage ?? ""),
    });
  });

  return docs;
}

/**
 * Every word of the query must appear; names that start with it rank first.
 * A stall or program row is matched on its own text, not its festival's name, so
 * searching a festival lists the festival instead of dumping all its rows.
 */
export function searchAll(rawQuery: string): Record<SearchKind, SearchResult[]> {
  const grouped: Record<SearchKind, SearchResult[]> = { festival: [], vendor: [], program: [] };
  const query = normalize(rawQuery.slice(0, QUERY_MAX));
  if (query.length < 2) return grouped;
  const words = query.split(" ");
  index ??= buildIndex();

  for (const doc of index) {
    const haystack = `${doc.name} ${doc.rest}`;
    if (!words.every((word) => haystack.includes(word))) continue;
    let score = 3;
    if (doc.name === query) score = 0;
    else if (doc.name.startsWith(query)) score = 1;
    else if (words.every((word) => doc.name.includes(word))) score = 2;
    grouped[doc.kind].push({ id: doc.id, kind: doc.kind, title: doc.title, subtitle: doc.subtitle, href: doc.href, score });
  }

  for (const kind of Object.keys(grouped) as SearchKind[]) {
    grouped[kind] = grouped[kind].sort((a, b) => a.score - b.score).slice(0, RESULTS_PER_KIND);
  }
  return grouped;
}
