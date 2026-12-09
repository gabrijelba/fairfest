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
    dateFrom: "2026-08-26",
    dateTo: "2026-09-06",
    location: "Plato iza Stare gimnazije, Mostar",
    heroImage: "/festivals/moba.svg",
    modules: ["program", "info"],
  },
  {
    slug: "jala-buba-daleka-obala",
    name: "Jala Brat & Buba Corelli",
    dateFrom: "2026-08-14",
    dateTo: "2026-08-14",
    location: "Daleka Obala, Mostar",
    heroImage: "/festivals/moba.svg",
    modules: ["tickets", "program", "info"],
    ticketTypes: [
      { id: 1, name: "Ulaznica", priceKM: 40, maxResaleKM: 40 },
      { id: 2, name: "VIP ulaznica", priceKM: 80, maxResaleKM: 80 },
    ],
  },
  {
    slug: "zvjezdano-nebo",
    name: "Zvjezdano nebo festival",
    dateFrom: "2026-09-11",
    dateTo: "2026-09-12",
    location: "Mostar",
    heroImage: "/festivals/moba.svg",
    modules: ["tickets", "program", "info"],
    ticketTypes: [
      { id: 3, name: "Dnevna ulaznica", priceKM: 30, maxResaleKM: 30 },
      { id: 4, name: "Festivalska ulaznica (2 dana)", priceKM: 50, maxResaleKM: 50 },
    ],
  },
  {
    slug: "ultra-europe",
    name: "Ultra Europe 2027",
    dateFrom: "2027-07-09",
    dateTo: "2027-07-11",
    location: "Park mladeži, Split",
    heroImage: "/festivals/moba.svg",
    modules: ["tickets", "program", "info"],
    ticketTypes: [
      { id: 5, name: "GA ulaznica (3 dana)", priceKM: 460, maxResaleKM: 460 },
      { id: 6, name: "Fan Pit (3 dana)", priceKM: 585, maxResaleKM: 585 },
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
