import type { Metadata } from "next";
import { TicketsScreen } from "@/components/tickets-screen";

export const metadata: Metadata = {
  title: "Ulaznice",
};

export default function TicketsPage() {
  return <TicketsScreen />;
}
