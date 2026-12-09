import type { Metadata } from "next";
import { GateScan } from "@/components/gate-scan";

export const metadata: Metadata = {
  title: "Ulaz",
};

export default function ScanPage() {
  return <GateScan />;
}
