// Festival colours, used ONLY on the festival card and the hero header of /f/[slug].
// Everything else (buttons, nav, payments) stays FairFest orange. Text contrast checked (WCAG ≥ 4.5:1).
export type FestivalTheme = {
  bg: string; // card / hero background
  text: string; // main text on bg
  accent: string; // date, badge
  logo?: string; // festival logo in /public
};

export const festivalThemes: Record<string, FestivalTheme> = {
  "siroki-food-fest": { bg: "#0B0F17", text: "#FFFFFF", accent: "#F4B236", logo: "/festivals/siroki-food-fest/logo.svg" },
  mladifest: { bg: "#FFFFFF", text: "#0054AE", accent: "#0054AE", logo: "/festivals/mladifest/logo.webp" },
  "moba-fest": { bg: "#72AFDF", text: "#0A0A0A", accent: "#FFFFFF", logo: "/festivals/moba-fest/logo.svg" },
  "jala-buba-daleka-obala": { bg: "#171717", text: "#FFFFFF", accent: "#DEE21B", logo: "/festivals/jala-buba-daleka-obala/logo.png" },
  "zvjezdano-nebo": { bg: "#0B1026", text: "#FFFFFF", accent: "#F4DEA6" },
  "beer-fest-ljubuski": { bg: "#42488A", text: "#EAE4D8", accent: "#F04E36", logo: "/festivals/beer-fest-ljubuski/logo.svg" },
  "advent-mostar": { bg: "#851A23", text: "#FFFFFF", accent: "#F4DEA6", logo: "/festivals/advent-mostar/logo.svg" },
  "vision-days": { bg: "#002A5F", text: "#FFFFFF", accent: "#3DEEFE", logo: "/festivals/vision-days/logo.svg" },
  "ultra-europe": { bg: "#000000", text: "#FFFFFF", accent: "#CCCCCC", logo: "/festivals/ultra-europe/logo.png" },
};

export function getFestivalTheme(slug: string): FestivalTheme | undefined {
  return festivalThemes[slug];
}
