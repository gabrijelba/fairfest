import { cn } from "@/lib/utils";

/** The ticket is paper: white with ink text in both themes, so it uses fixed colours, not theme tokens. */
export const PAPER = "#ffffff";
export const INK = "#0a0a0a";
export const MUTED = "#595959";
export const TRACK = "#e6e6e6";
export const ACCENT = "#c2410c";
export const URGENT = "#b42318";
export const EDGE = "border border-[#dedede] dark:border-0";

export function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] leading-snug" style={{ color: MUTED }}>
        {label}
      </dt>
      <dd className="text-[15px] leading-snug font-medium break-words" style={{ color: INK }}>
        {value}
      </dd>
    </div>
  );
}

export function TicketPhoto({
  image,
  focus,
  className,
}: {
  image?: string;
  focus?: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn("rounded-[18px] bg-cover", className)}
      style={{
        backgroundColor: "#1f3a5f",
        backgroundImage: image ? `url(${image})` : undefined,
        backgroundPosition: focus ?? "50% 50%",
      }}
    />
  );
}

/** Dashed tear with two circles the article clips into notches. `surface` is the colour showing through the cut-outs. */
export function Perforation({
  surface = "var(--background)",
  framed = true,
}: {
  surface?: string;
  /** Same border as the ticket. Off when the ticket sits on a coloured screen. */
  framed?: boolean;
}) {
  const ring = framed ? EDGE : "border border-transparent";
  return (
    <div aria-hidden className="relative h-6">
      <div className="absolute inset-x-4 top-1/2 border-t-2 border-dashed border-[#bdbdbd]" />
      <div className={cn("absolute top-0 -left-[13px] size-6 rounded-full", ring)} style={{ backgroundColor: surface }} />
      <div className={cn("absolute top-0 -right-[13px] size-6 rounded-full", ring)} style={{ backgroundColor: surface }} />
    </div>
  );
}
