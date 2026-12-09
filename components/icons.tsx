import type { ReactNode, SVGProps } from "react";
import type { LucideProps } from "lucide-react";
import {
  Camera as LucideCamera,
  Check as LucideCheck,
  CreditCard as LucideCreditCard,
  ChevronLeft as LucideChevronLeft,
  List as LucideList,
  Loader2Icon as LucideLoader2Icon,
  LogOut as LucideLogOut,
  Minus as LucideMinus,
  Moon as LucideMoon,
  Navigation as LucideNavigation,
  Pencil as LucidePencil,
  Plus as LucidePlus,
  Sun as LucideSun,
  Trash2 as LucideTrash2,
  TriangleAlertIcon as LucideTriangleAlertIcon,
  UserRound as LucideUserRound,
  XIcon as LucideXIcon,
} from "lucide-react";

/**
 * FairFest icons.
 * Brand icons (Ff*) come from the brand book style: 32×32 grid, 2px stroke,
 * square caps, mitered corners. Lucide is only used where no brand icon exists,
 * and is drawn with square caps and a 1.5 stroke so both sets look the same at 24px.
 */
export type AppIconProps = LucideProps;

export type AppIcon = (props: AppIconProps) => ReactNode;

/** Lucide stroke widths are on a 24 grid; brand icons are on a 32 grid. */
const LUCIDE_TO_BRAND = 32 / 24;

function brandIcon(name: string, shapes: ReactNode): AppIcon {
  function BrandIcon({ size = 24, strokeWidth, color = "currentColor", absoluteStrokeWidth: _abs, ...rest }: AppIconProps) {
    const width = strokeWidth === undefined ? 2 : Number(strokeWidth) * LUCIDE_TO_BRAND * 0.75;
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="square"
        strokeLinejoin="miter"
        data-icon={name}
        aria-hidden
        {...(rest as SVGProps<SVGSVGElement>)}
      >
        {shapes}
      </svg>
    );
  }
  BrandIcon.displayName = `FfIcon(${name})`;
  return BrandIcon;
}

function lucide(Icon: AppIcon): AppIcon {
  return function AppIconView(props: AppIconProps) {
    return <Icon strokeWidth={1.5} strokeLinecap="square" strokeLinejoin="miter" {...props} />;
  };
}

// ---------- Brand icons (from Petar's FairFest icon set) ----------
export const FfClock = brandIcon("clock", <><circle cx="16" cy="16" r="12" /> <path d="M16 9 V16 H21" /></>);
export const FfCocktail = brandIcon("cocktail", <><path d="M5 6 H27 L16 18 Z" /> <path d="M11 10 H21" /> <path d="M16 18 V27" /> <path d="M11 27 H21" /></>);
export const FfDrink = brandIcon("drink", <><path d="M8 5 H21 V28 H8 Z" /> <path d="M8 10 H21" /> <path d="M21 13 H26 V22 H21" /> <path d="M12 15 V23" /> <path d="M17 15 V23" /></>);
export const FfEntranceExit = brandIcon("entrance-exit", <><path d="M14 9 V4 H26 V28 H14 V23" /> <path d="M4 16 H19" /> <path d="M15 12 L19 16 L15 20" /></>);
export const FfError = brandIcon("error", <><circle cx="16" cy="16" r="12" /> <path d="M11 11 L21 21" /> <path d="M21 11 L11 21" /></>);
export const FfFavorite = brandIcon("favorite", <><path d="M16 27 L5 16 V10 L8 7 H12 L16 11 L20 7 H24 L27 10 V16 Z" /></>);
export const FfFilter = brandIcon("filter", <><path d="M4 6 H28 L19 17 V25 L13 28 V17 Z" /></>);
export const FfFirstAid = brandIcon("first-aid", <><path d="M4 9 H28 V27 H4 Z" /> <path d="M12 9 V5 H20 V9" /> <path d="M14 13 H18 V16 H21 V20 H18 V23 H14 V20 H11 V16 H14 Z" /></>);
export const FfFood = brandIcon("food", <><path d="M7 4 V11 H13 V4" /> <path d="M10 4 V28" /> <path d="M22 28 V4 L26 8 V17 H22" /></>);
export const FfHome = brandIcon("home", <><path d="M4 15 L16 5 L28 15" /> <path d="M8 12 V27 H24 V12" /> <path d="M13 27 V20 H19 V27" /></>);
export const FfInfoPoint = brandIcon("info-point", <><path d="M6 4 H26 V20 H6 Z" /> <path d="M16 8 V9" /> <path d="M16 12 V16" /> <path d="M16 20 V28" /> <path d="M12 28 H20" /></>);
export const FfInfo = brandIcon("info", <><circle cx="16" cy="16" r="12" /> <path d="M16 10 V11" /> <path d="M16 15 V22" /></>);
export const FfLanguage = brandIcon("language", <><circle cx="16" cy="16" r="12" /> <ellipse cx="16" cy="16" rx="5" ry="12"/> <path d="M4 16 H28" /></>);
export const FfLocation = brandIcon("location", <><path d="M16 27 L9 19 A9 9 0 1 1 23 19 Z" /> <circle cx="16" cy="13.5" r="3" /></>);
export const FfLock = brandIcon("lock", <><path d="M7 14 H25 V28 H7 Z" /> <path d="M11 14 V10 A5 5 0 0 1 21 10 V14" /> <path d="M16 19 V23" /></>);
export const FfMap = brandIcon("map", <><path d="M4 8 L11 5 L21 9 L28 6 V24 L21 27 L11 23 L4 26 Z" /> <path d="M11 5 V23" /> <path d="M21 9 V27" /></>);
// Not in Petar's set: drawn in the same style for "whole map".
export const FfMapFit = brandIcon("map-fit", <><path d="M4 11 V4 H11" /> <path d="M21 4 H28 V11" /> <path d="M28 21 V28 H21" /> <path d="M11 28 H4 V21" /></>);
export const FfNfc = brandIcon("nfc", <><path d="M9 12 A4 4 0 0 0 9 20" /> <path d="M9 7 A9 9 0 0 0 9 25" /> <path d="M9 2 A14 14 0 0 0 9 30" /></>);
export const FfOffline = brandIcon("offline", <><path d="M12.46 21.46 A5 5 0 0 1 19.54 21.46" /> <path d="M8.93 17.93 A10 10 0 0 1 23.07 17.93" /> <path d="M5.39 14.39 A15 15 0 0 1 26.61 14.39" /> <path d="M16 25 V26" /> <path d="M5 5 L27 27" /></>);
export const FfParking = brandIcon("parking", <><path d="M4 4 H28 V28 H4 Z" /> <path d="M12 23 V9 H19 L21 11 V15 L19 17 H12" /></>);
export const FfPay = brandIcon("pay", <><path d="M5 4 H16 V28 H5 Z" /> <path d="M9 8 H12" /> <path d="M9 24 H12" /> <path d="M20 12 A5 5 0 0 1 20 20" /> <path d="M22.79 9.11 A9 9 0 0 1 22.79 22.89" /></>);
export const FfProgram = brandIcon("program", <><path d="M14 27 H5 V7 H27 V14" /> <path d="M5 12 H27" /> <path d="M11 4 V8" /> <path d="M21 4 V8" /> <circle cx="22" cy="22" r="6" /> <path d="M22 19 V22 H25" /></>);
export const FfQrScan = brandIcon("qr-scan", <><path d="M4 10 V4 H10" /> <path d="M22 4 H28 V10" /> <path d="M28 22 V28 H22" /> <path d="M10 28 H4 V22" /> <path d="M9 9 H14 V14 H9 Z" /> <path d="M18 9 H23 V14 H18 Z" /> <path d="M9 18 H14 V23 H9 Z" /> <path d="M18 18 V23 H23" /></>);
export const FfReceipt = brandIcon("receipt", <><path d="M7 4 H25 V28 L22 25 L19 28 L16 25 L13 28 L10 25 L7 28 Z" /> <path d="M11 10 H21" /> <path d="M11 15 H21" /> <path d="M11 20 H17" /></>);
export const FfRefund = brandIcon("refund", <><path d="M4 16 H20 V27 H4 Z" /> <path d="M4 20 H20" /> <path d="M26 22 V7 H12 V11" /> <path d="M8 8 L12 12 L16 8" /></>);
export const FfReminder = brandIcon("reminder", <><path d="M9 22 V13 A7 7 0 0 1 23 13 V22" /> <path d="M6 22 H26" /> <path d="M16 4 V5" /> <path d="M13 27 H19" /></>);
export const FfSearch = brandIcon("search", <><circle cx="14" cy="14" r="8" /> <path d="M20 20 L27 27" /></>);
export const FfSplit = brandIcon("split", <><circle cx="9" cy="16" r="5" /> <path d="M9 14 V18" /> <path d="M14 16 H18" /> <path d="M18 16 L26 8" /> <path d="M20 8 H26 V14" /> <path d="M18 16 L26 24" /> <path d="M20 24 H26 V18" /></>);
export const FfSponsor = brandIcon("sponsor", <><path d="M16 4 L19.06 12.29 L27.89 12.64 L20.95 18.11 L23.35 26.61 L16 21.7 L8.65 26.61 L11.05 18.11 L4.11 12.64 L12.94 12.29 Z" /></>);
export const FfStage = brandIcon("stage", <><path d="M18 14 V4 H24 V8" /> <circle cx="15" cy="14" r="3" /> <path d="M4 21 H28 V27 H4 Z" /></>);
export const FfSuccess = brandIcon("success", <><circle cx="16" cy="16" r="12" /> <path d="M10 16 L14 20 L22 12" /></>);
export const FfSync = brandIcon("sync", <><path d="M6 16 A10 10 0 0 1 24.66 11" /> <path d="M25 5 V11 H19" /> <path d="M26 16 A10 10 0 0 1 7.34 21" /> <path d="M7 27 V21 H13" /></>);
export const FfTicket = brandIcon("ticket", <><path d="M4 8 H28 V13 A3 3 0 0 0 28 19 V24 H4 V19 A3 3 0 0 0 4 13 Z" /> <path d="M20 11 V13" /> <path d="M20 19 V21" /></>);
export const FfTopUp = brandIcon("top-up", <><path d="M5 11 H27 V27 H5 Z" /> <path d="M5 11 L22 5 V11" /> <path d="M16 15 V23" /> <path d="M12 19 H20" /></>);
export const FfVerifiedOnchain = brandIcon("verified-onchain", <><path d="M16 3 L27 7 V16 Q27 23 16 29 Q5 23 5 16 V7 Z" /> <path d="M14 12 H9 V20 H14" /> <path d="M18 12 H23 V20 H18" /> <path d="M12 16 H20" /></>);
export const FfWallet = brandIcon("wallet", <><path d="M5 11 H27 V27 H5 Z" /> <path d="M5 11 L22 5 V11" /> <path d="M27 16 H21 V22 H27" /></>);
export const FfWc = brandIcon("wc", <><path d="M4 10 L7 22 L10 14 L13 22 L16 10" /> <path d="M28 10 H20 V22 H28" /></>);
// ---------- Names used across the app (kept stable) ----------
export const CalendarDays = FfProgram;
export const CircleCheckIcon = FfSuccess;
export const Heart = FfFavorite;
export const Home = FfHome;
export const Info = FfInfo;
export const InfoIcon = FfInfo;
export const Map = FfMap;
export const MapPin = FfLocation;
export const Music = FfStage;
export const OctagonXIcon = FfError;
export const Ticket = FfTicket;
export const Wallet = FfWallet;

// No brand icon yet: lucide drawn in brand style.
export const Camera = lucide(LucideCamera);
export const Check = lucide(LucideCheck);
export const CreditCard = lucide(LucideCreditCard);
export const ChevronLeft = lucide(LucideChevronLeft);
export const List = lucide(LucideList);
export const Loader2Icon = lucide(LucideLoader2Icon);
export const LogOut = lucide(LucideLogOut);
export const Minus = lucide(LucideMinus);
export const Moon = lucide(LucideMoon);
export const Navigation = lucide(LucideNavigation);
export const Pencil = lucide(LucidePencil);
export const Plus = lucide(LucidePlus);
export const Sun = lucide(LucideSun);
export const Trash = lucide(LucideTrash2);
export const TriangleAlertIcon = lucide(LucideTriangleAlertIcon);
export const User = lucide(LucideUserRound);
export const XIcon = lucide(LucideXIcon);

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
