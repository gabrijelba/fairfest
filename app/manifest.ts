import type { MetadataRoute } from "next";
import { backgroundColor, themeColor } from "@/lib/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FairFest",
    short_name: "FairFest",
    description: "Ulaznica, novčanik i info za festivale. Samo telefon.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: backgroundColor,
    theme_color: themeColor,
    lang: "hr",
    categories: ["entertainment", "lifestyle"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
