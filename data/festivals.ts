import { festivalStatus } from "./demo";
import type { Festival } from "./types";

const festivalSeeds: Omit<Festival, "status">[] = [
  {
    slug: "siroki-food-fest",
    name: "Široki Food Festival",
    dateFrom: "2026-08-03",
    dateTo: "2026-08-05",
    location: "Široki Brijeg",
    heroImage: "/festivals/siroki.svg",
    modules: ["map", "vendors", "wallet", "pay", "sponsors", "program"],
    sponsor: {
      name: "Hercegovina vino",
      logo: "/sponsors/hercegovina.svg",
      offer: "Čaša vina uz račun iznad 20 KM",
    },
  },
  {
    slug: "mladifest",
    name: "Mladifest Međugorje",
    dateFrom: "2026-08-01",
    dateTo: "2026-08-06",
    location: "Međugorje",
    heroImage: "/festivals/mladifest.svg",
    modules: ["program", "multilingual", "info"],
  },
  {
    slug: "moba-fest",
    name: "Moba Fest",
    dateFrom: "2026-08-21",
    dateTo: "2026-08-23",
    location: "Mostar",
    heroImage: "/festivals/moba.svg",
    modules: ["tickets", "program", "wallet"],
    ticketTypes: [
      { id: 1, name: "Dnevna ulaznica", priceKM: 15, maxResaleKM: 20 },
      { id: 2, name: "Vikend ulaznica", priceKM: 25, maxResaleKM: 30 },
    ],
  },
];

export const festivals: Festival[] = festivalSeeds.map((festival) => ({
  ...festival,
  status: festivalStatus(festival.dateFrom, festival.dateTo),
}));

export function getFestival(slug: string) {
  return festivals.find((festival) => festival.slug === slug);
}
