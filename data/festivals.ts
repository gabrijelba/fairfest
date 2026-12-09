import { festivalStatus } from "./demo";
import type { Festival } from "./types";

const festivalSeeds: Omit<Festival, "status">[] = [
  {
    slug: "siroki-food-fest",
    name: "Street Food Fest Široki Brijeg",
    dateFrom: "2026-08-03",
    dateTo: "2026-08-05",
    location: "Park Sajmište, Široki Brijeg",
    heroImage: "/festivals/siroki.svg",
    modules: ["map", "vendors", "wallet", "pay", "sponsors", "program"],
    sponsor: {
      name: "Carlsberg",
      logo: "/sponsors/beer-sponsor.svg",
      offer: "Carlsberg Cheers Cam i −20% na točeno pivo u Happy Hour zoni",
    },
  },
  {
    slug: "mladifest",
    name: "Mladifest Međugorje",
    dateFrom: "2026-08-01",
    dateTo: "2026-08-06",
    location: "Vanjski oltar crkve sv. Jakova, Međugorje",
    heroImage: "/festivals/mladifest.svg",
    modules: ["program", "multilingual", "info"],
  },
  {
    slug: "moba-fest",
    name: "Moba Street Food Festival",
    dateFrom: "2026-08-21",
    dateTo: "2026-08-23",
    location: "Plato iza Stare gimnazije, Mostar",
    heroImage: "/festivals/moba.svg",
    modules: ["tickets", "program", "wallet"],
    ticketTypes: [
      { id: 1, name: "Dnevna ulaznica", priceKM: 15, maxResaleKM: 15 },
      { id: 2, name: "Festivalska ulaznica (3 dana)", priceKM: 35, maxResaleKM: 35 },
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
