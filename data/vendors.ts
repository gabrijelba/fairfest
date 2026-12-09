import type { Vendor } from "./types";

/** mapPos is in a 360×520 venue SVG. Vendor 3 is the demo pay stall. */
export const vendors: Vendor[] = [
  {
    id: 1,
    festivalSlug: "siroki-food-fest",
    name: "Ćevapi kod Stipe",
    category: "food",
    mapPos: { x: 28, y: 56, w: 128, h: 76 },
    wallet: "0x1111111111111111111111111111111111111111",
    menu: [
      { name: "Ćevapi 10 kom", priceKM: 10 },
      { name: "Somun", priceKM: 1 },
      { name: "Ajvar", priceKM: 1.5 },
    ],
  },
  {
    id: 2,
    festivalSlug: "siroki-food-fest",
    name: "Sir i med",
    category: "food",
    mapPos: { x: 200, y: 150, w: 120, h: 72 },
    wallet: "0x2222222222222222222222222222222222222222",
    menu: [
      { name: "Sir", priceKM: 6 },
      { name: "Med", priceKM: 8 },
    ],
  },
  {
    id: 3,
    festivalSlug: "siroki-food-fest",
    name: "Hercegovačko pivo",
    category: "drink",
    mapPos: { x: 70, y: 300, w: 150, h: 84 },
    wallet: "0x3333333333333333333333333333333333333333",
    sponsored: true,
    menu: [
      { name: "Pivo 0,5 l", priceKM: 5 },
      { name: "Pivo 0,3 l", priceKM: 3 },
    ],
  },
  {
    id: 4,
    festivalSlug: "siroki-food-fest",
    name: "Pečenje",
    category: "food",
    mapPos: { x: 188, y: 36, w: 140, h: 80 },
    wallet: "0x4444444444444444444444444444444444444444",
    menu: [
      { name: "Janjetina", priceKM: 14 },
      { name: "Ražnjići", priceKM: 9 },
    ],
  },
  {
    id: 5,
    festivalSlug: "siroki-food-fest",
    name: "Kolači kod Ane",
    category: "food",
    mapPos: { x: 24, y: 168, w: 150, h: 80 },
    wallet: "0x5555555555555555555555555555555555555555",
    menu: [
      { name: "Hurmašica", priceKM: 2 },
      { name: "Baklava", priceKM: 3 },
      { name: "Kava", priceKM: 1.5 },
    ],
  },
  {
    id: 6,
    festivalSlug: "siroki-food-fest",
    name: "Domaći sokovi",
    category: "drink",
    mapPos: { x: 200, y: 408, w: 136, h: 80 },
    wallet: "0x6666666666666666666666666666666666666666",
    menu: [
      { name: "Sok od jabuke", priceKM: 3 },
      { name: "Sok od višnje", priceKM: 3 },
      { name: "Limunada", priceKM: 2.5 },
    ],
  },
];

export function getVendors(festivalSlug: string) {
  return vendors.filter((vendor) => vendor.festivalSlug === festivalSlug);
}
