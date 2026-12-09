import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ulaznice",
};

export default function TicketsPage() {
  return (
    <div className="flex flex-col gap-2 px-4 pt-6">
      <h1 className="text-3xl font-semibold tracking-tight">Ulaznice</h1>
      <p className="text-base text-muted-foreground">Kupi ulaznicu i pokaži QR na ulazu.</p>
    </div>
  );
}
