import { festivalStatus } from "./demo";
import type { Festival } from "./types";

const festivalSeeds: Omit<Festival, "status">[] = [
  {
    slug: "siroki-food-fest",
    name: "Carlsberg Street Food Fest",
    dateFrom: "2026-08-03",
    dateTo: "2026-08-05",
    location: "Park širokobrijeških branitelja, Široki Brijeg",
    heroImage: "/festivals/siroki-food-fest/hero.webp",
    kind: "Street food",
    description: "Najdugovječniji festival ulične hrane u BiH. Burgeri, pizza i domaća jela u parku, a navečer koncerti na otvorenom.",
    heroFocus: "50% 20%",
    modules: ["map", "vendors", "wallet", "pay", "sponsors", "program"],
    sponsor: {
      name: "Carlsberg",
      logo: "/festivals/siroki-food-fest/carlsberg.webp",
      offer: "Carlsberg Cheers Cam i −20% na točeno pivo u Happy Hour zoni",
    },
  },
  {
    slug: "mladifest",
    name: "Mladifest Međugorje",
    dateFrom: "2026-08-01",
    dateTo: "2026-08-06",
    location: "Vanjski oltar crkve sv. Jakova, Međugorje",
    heroImage: "/festivals/mladifest/hero.webp",
    kind: "Molitveni susret",
    description: "Međunarodni molitveni susret mladih, svakog kolovoza u Međugorju od 1989. Program i upute dostupni su na pet jezika.",
    modules: ["program", "multilingual", "info"],
  },
  {
    slug: "moba-fest",
    name: "Moba Street Food Festival",
    dateFrom: "2026-08-26",
    dateTo: "2026-09-06",
    location: "Plato iza Stare gimnazije, Mostar",
    heroImage: "/festivals/moba-fest/hero.webp",
    kind: "Street food",
    description: "Dvanaest dana ulične hrane, piva i koncerata na platou iza Stare gimnazije u Mostaru.",
    modules: ["program", "info"],
  },
  {
    slug: "jala-buba-daleka-obala",
    name: "Jala Brat & Buba Corelli",
    dateFrom: "2026-08-14",
    dateTo: "2026-08-14",
    location: "Daleka Obala, Mostar",
    heroImage: "/festivals/jala-buba-daleka-obala/hero.webp",
    kind: "Koncert",
    description: "Koncert na otvorenom na Dalekoj obali. Ulaznica je vezana uz tebe, ne može se kopirati i vrijedi samo jednom.",
    heroFocus: "50% 10%",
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
    heroImage: "/festivals/zvjezdano-nebo/hero.webp",
    kind: "Koncert",
    description: "Dvije koncertne večeri u Mostaru. Uzmi ulaznicu za jednu večer ili za obje.",
    heroFocus: "50% 0%",
    modules: ["tickets", "program", "info"],
    ticketTypes: [
      { id: 3, name: "Dnevna ulaznica", priceKM: 30, maxResaleKM: 30 },
      { id: 4, name: "Festivalska ulaznica (2 dana)", priceKM: 50, maxResaleKM: 50 },
    ],
  },
  {
    slug: "beer-fest-ljubuski",
    name: "Beer Fest Ljubuški",
    dateFrom: "2026-08-08",
    dateTo: "2026-08-09",
    location: "Trg dr. Franje Tuđmana, Ljubuški",
    heroImage: "/festivals/beer-fest-ljubuski/hero.webp",
    kind: "Pivo i glazba",
    description: "Dvije večeri piva, hrane i koncerata na Trgu dr. Franje Tuđmana.",
    modules: ["program", "info"],
  },
  {
    slug: "advent-mostar",
    name: "Advent u Mostaru",
    dateFrom: "2026-11-27",
    dateTo: "2027-01-08",
    location: "Park Zrinjevac i Šetnica, Mostar",
    heroImage: "/festivals/advent-mostar/hero.webp",
    kind: "Advent",
    description: "Kućice s hranom, pićem i suvenirima u Parku Zrinjevac i na Šetnici, uz koncerte na bini.",
    modules: ["program", "info"],
  },
  {
    slug: "vision-days",
    name: "Vision Days 2027",
    dateFrom: "2027-05-20",
    dateTo: "2027-05-21",
    location: "Mepas Mall / CineStar, Mostar",
    heroImage: "/festivals/vision-days/hero.webp",
    kind: "IT konferencija",
    description: "Dva dana predavanja i druženja o IT sigurnosti. Dani koji se pamte!",
    modules: ["tickets", "program", "info"],
    ticketTypes: [
      { id: 7, name: "Early Bird (do 9. 2.)", priceKM: 480, maxResaleKM: 480 },
      { id: 8, name: "Regular (do 11. 5.)", priceKM: 580, maxResaleKM: 580 },
      { id: 9, name: "Last minute (do 18. 5.)", priceKM: 680, maxResaleKM: 680 },
    ],
  },
  {
    slug: "ultra-europe",
    name: "Ultra Europe 2027",
    dateFrom: "2027-07-09",
    dateTo: "2027-07-11",
    location: "Park mladeži, Split",
    heroImage: "/festivals/ultra-europe/hero.webp",
    kind: "Elektronička glazba",
    description: "Tri dana elektroničke glazbe u Parku mladeži u Splitu. Ulaz 18+.",
    modules: ["tickets", "program", "info"],
    ticketTypes: [
      { id: 5, name: "GA ulaznica (3 dana)", priceKM: 460, maxResaleKM: 460 },
      { id: 6, name: "Fan Pit (3 dana)", priceKM: 585, maxResaleKM: 585 },
    ],
  },

];

export const festivals: Festival[] = festivalSeeds
  .map((festival) => ({
    ...festival,
    status: festivalStatus(festival.dateFrom, festival.dateTo),
  }))
  .sort((a, b) => a.dateFrom.localeCompare(b.dateFrom));

export function getFestival(slug: string) {
  return festivals.find((festival) => festival.slug === slug);
}
