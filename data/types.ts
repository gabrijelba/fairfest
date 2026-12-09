/**
 * Demo content types from FAIRFEST_SPEC section 5.
 * priceKM is the amount in KM (5 = 5,00 KM). Chain calls use cents (×100).
 */

export type Module =
  | "map"
  | "vendors"
  | "wallet"
  | "pay"
  | "tickets"
  | "program"
  | "info"
  | "multilingual"
  | "sponsors";

export type Festival = {
  slug: string;
  name: string;
  status: "now" | "upcoming";
  dateFrom: string;
  dateTo: string;
  location: string;
  heroImage: string;
  /** Short label for the kind of festival, shown as a chip on the festival page. */
  kind: string;
  /** One or two sentences under the festival name. */
  description: string;
  /** CSS background-position for the hero photo. Default "50% 50%". */
  heroFocus?: string;
  modules: Module[];
  sponsor?: { name: string; logo: string; offer?: string };
  ticketTypes?: { id: number; name: string; priceKM: number; maxResaleKM: number }[];
};

export type Vendor = {
  id: number; // = vendorId registered in FestivalPay
  festivalSlug: string;
  name: string;
  category: "food" | "drink" | "merch";
  mapPos: { x: number; y: number; w: number; h: number }; // hut footprint, in VenueTerrain units
  image?: string; // photo for the map card, a drawn hut is shown without it
  wallet: `0x${string}`;
  sponsored?: boolean;
  menu: { name: string; priceKM: number }[];
};

export type ProgramItem = {
  festivalSlug: string;
  start: string;
  end: string;
  title: Record<string, string>;
  stage?: string;
};
