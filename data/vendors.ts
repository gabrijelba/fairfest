import type { Vendor } from "./types";

/**
 * Demo content (Jakov, 9. 12.). mapPos is in the 620×1160 map of components/venue-terrain.tsx.
 * id = vendorId registered in FestivalPay. Vendor 3 is the sponsored demo pay stall.
 * Wallets are placeholders until the Web3 teammate sends real vendor addresses.
 */
export const vendors: Vendor[] = [
  {
    id: 1,
    festivalSlug: "siroki-food-fest",
    name: "Von Herzog",
    category: "food",
    mapPos: { x: 231, y: 502.5, w: 22, h: 13 },
    image: "/festivals/siroki-food-fest/stalls/von-herzog.webp",
    wallet: "0xfdf44b385a55b1f55f6fbf6a1f220df5ace34129",
    menu: [
      { name: "The Classic Burger", priceKM: 8.5 },
      { name: "Don Bacone Burger", priceKM: 9.5 },
      { name: "Autorski Street Tacos (2 kom)", priceKM: 10 },
      { name: "Pomfrit", priceKM: 4 },
    ],
  },
  {
    id: 2,
    festivalSlug: "siroki-food-fest",
    name: "Bjørn Pizzerija",
    category: "food",
    mapPos: { x: 277, y: 507.5, w: 22, h: 13 },
    wallet: "0x518909d2af8897ebf962a89f80a4761e3440ed80",
    menu: [
      { name: "Margherita Napoletana", priceKM: 11 },
      { name: "Mortadella & Pistacchio", priceKM: 15 },
      { name: "Truffle Pizza", priceKM: 16 },
    ],
  },
  {
    id: 3,
    festivalSlug: "siroki-food-fest",
    name: "Carlsberg Beer & Craft Zona",
    category: "drink",
    mapPos: { x: 320, y: 512, w: 22, h: 13 },
    image: "/festivals/siroki-food-fest/stalls/carlsberg.webp",
    wallet: "0xfe4bdc699c6551d754310c7f4d4065add281be20",
    sponsored: true,
    menu: [
      { name: "Carlsberg točeno 0,5 l", priceKM: 5 },
      { name: "Hercegovačko pivo 0,5 l", priceKM: 5 },
      { name: "Točeno pivo 0,3 l", priceKM: 3.5 },
      { name: "Voda Leda 0,25 l", priceKM: 2 },
    ],
  },
  {
    id: 4,
    festivalSlug: "siroki-food-fest",
    name: "Moderuša by Antonija Rittuper",
    category: "food",
    mapPos: { x: 344, y: 552.5, w: 22, h: 13 },
    image: "/festivals/siroki-food-fest/stalls/moderusa.webp",
    wallet: "0xfdf44b385a55b1f55f6fbf6a1f220df5ace34129",
    menu: [
      { name: "Nagrađivana Pura Moderuša", priceKM: 11 },
      { name: "Sporo kuhana janjetina u pecivu", priceKM: 14 },
      { name: "Kreativni domaći desert", priceKM: 6.5 },
    ],
  },
  {
    id: 5,
    festivalSlug: "siroki-food-fest",
    name: "Profa23 Street Food",
    category: "food",
    mapPos: { x: 315, y: 590.5, w: 22, h: 13 },
    image: "/festivals/siroki-food-fest/stalls/profa23.webp",
    wallet: "0xfdf44b385a55b1f55f6fbf6a1f220df5ace34129",
    menu: [
      { name: "Azijski wok s piletinom", priceKM: 12 },
      { name: "Sushi rolice (8 kom)", priceKM: 14 },
      { name: "Kreativni street sendvič", priceKM: 9.5 },
    ],
  },
  {
    id: 6,
    festivalSlug: "siroki-food-fest",
    name: "Cocktail & Refresh Bar",
    category: "drink",
    mapPos: { x: 271, y: 586.5, w: 22, h: 13 },
    wallet: "0xfe4bdc699c6551d754310c7f4d4065add281be20",
    menu: [
      { name: "Signature ljetni koktel", priceKM: 9 },
      { name: "Gin Tonic", priceKM: 8 },
      { name: "Homemade Ice Tea 0,3 l", priceKM: 3 },
      { name: "Gazirani sok 0,25 l", priceKM: 3 },
    ],
  },
];

export function getVendors(festivalSlug: string) {
  return vendors.filter((vendor) => vendor.festivalSlug === festivalSlug);
}

export function getVendor(id: number) {
  return vendors.find((vendor) => vendor.id === id);
}
