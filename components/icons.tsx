import type { ReactNode } from "react";
import type { LucideProps } from "lucide-react";
import {
  CalendarDays as LucideCalendarDays,
  Check as LucideCheck,
  ChevronLeft as LucideChevronLeft,
  CircleCheckIcon as LucideCircleCheckIcon,
  Heart as LucideHeart,
  Home as LucideHome,
  Info as LucideInfo,
  InfoIcon as LucideInfoIcon,
  List as LucideList,
  Loader2Icon as LucideLoader2Icon,
  Map as LucideMap,
  MapPin as LucideMapPin,
  Minus as LucideMinus,
  Music as LucideMusic,
  Navigation as LucideNavigation,
  OctagonXIcon as LucideOctagonXIcon,
  Plus as LucidePlus,
  Ticket as LucideTicket,
  TriangleAlertIcon as LucideTriangleAlertIcon,
  Wallet as LucideWallet,
  XIcon as LucideXIcon,
} from "lucide-react";

export type AppIconProps = LucideProps;

export type AppIcon = (props: AppIconProps) => ReactNode;

function icon(Icon: AppIcon): AppIcon {
  return function AppIconView(props: AppIconProps) {
    return <Icon {...props} />;
  };
}

export const CalendarDays = icon(LucideCalendarDays);
export const Check = icon(LucideCheck);
export const ChevronLeft = icon(LucideChevronLeft);
export const CircleCheckIcon = icon(LucideCircleCheckIcon);
export const Heart = icon(LucideHeart);
export const Home = icon(LucideHome);
export const Info = icon(LucideInfo);
export const InfoIcon = icon(LucideInfoIcon);
export const List = icon(LucideList);
export const Loader2Icon = icon(LucideLoader2Icon);
export const Map = icon(LucideMap);
export const MapPin = icon(LucideMapPin);
export const Minus = icon(LucideMinus);
export const Music = icon(LucideMusic);
export const Navigation = icon(LucideNavigation);
export const OctagonXIcon = icon(LucideOctagonXIcon);
export const Plus = icon(LucidePlus);
export const Ticket = icon(LucideTicket);
export const TriangleAlertIcon = icon(LucideTriangleAlertIcon);
export const Wallet = icon(LucideWallet);
export const XIcon = icon(LucideXIcon);

export function AppleMark({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden>
      <path
        fill="currentColor"
        d="M11.2 8.4c0-1.6 1.3-2.4 1.4-2.4-.8-1.1-1.9-1.2-2.3-1.3-1-.1-1.9.6-2.4.6s-1.2-.6-2-.5c-1 .1-2 .6-2.5 1.6-1.1 1.9-.3 4.6.8 6.1.5.8 1.1 1.6 1.9 1.6.8 0 1-.5 2-.5s1.2.5 2 .5 1.3-.8 1.8-1.5c.6-.8.8-1.6.8-1.6s-1.5-.6-1.5-2.6zM9.8 3.7c.4-.5.7-1.2.6-1.9-.6 0-1.3.4-1.7.9-.4.4-.7 1.1-.6 1.8.7.1 1.3-.3 1.7-.8z"
      />
    </svg>
  );
}

export function GoogleMark({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 18 18" className={className} aria-hidden>
      <path fill="var(--mark-google-blue)" d="M17.6 9.2c0-.6-.1-1.2-.2-1.8H9v3.4h4.8c-.2 1.1-.8 2-1.8 2.6v2.2h2.9c1.7-1.6 2.7-3.9 2.7-6.4z" />
      <path fill="var(--mark-google-green)" d="M9 18c2.4 0 4.5-.8 6-2.2l-2.9-2.2c-.8.6-1.9.9-3.1.9-2.4 0-4.4-1.6-5.1-3.8H.9v2.3C2.4 16 5.5 18 9 18z" />
      <path fill="var(--mark-google-yellow)" d="M3.9 10.7c-.2-.6-.3-1.2-.3-1.7s.1-1.2.3-1.7V5H.9C.3 6.2 0 7.6 0 9s.3 2.8.9 4l3-2.3z" />
      <path fill="var(--mark-google-red)" d="M9 3.6c1.3 0 2.5.5 3.4 1.3l2.6-2.6C13.5.9 11.4 0 9 0 5.5 0 2.4 2 .9 5l3 2.3C4.6 5.2 6.6 3.6 9 3.6z" />
    </svg>
  );
}
