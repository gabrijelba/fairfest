# FairFest — Project Spec v2 (Hackathon by SUMIT 2026)

> Put this file in the repo root. Start every Cursor/Claude task with: "Read FAIRFEST_SPEC.md first."

## 0. Golden rule: this is a DEMO

This app is built in one day to be **shown on stage**, not to run a real festival.
- Anything complicated may be **faked with a convincing animation** and fake data, as long as it shows how it would work.
- Only a few things are real on-chain (section 8), because the jury will click the Basescan link.
- If something real doesn't work within its time box, **fake it and move on**. Never block the demo.
- Prefer simple code that works over correct architecture.

## 1. Product in one paragraph

FairFest is a mobile-first PWA for festivals, concerts and matches. One app holds the ticket, the wallet and all festival info. You come with just your phone: no plastic card (local festivals charge a non-refundable 4 KM for one), no top-up queue, no fake tickets. Web3 is used where parties don't trust each other: tickets that can't be copied or sold twice, and an instant revenue split between organizer and vendors that nobody can change after the festival starts.

## 2. Demo festivals

| Festival | Slug | Status | Modules |
|---|---|---|---|
| Široki Food Festival | `siroki-food-fest` | `now` | map, vendors+menus, wallet, pay, sponsors, program |
| Moba Fest | `moba-fest` | `upcoming` | tickets, program, wallet |
| Mladifest Međugorje | `mladifest` | `now` | program, multilingual texts, info (dress code). NO payments |

**Core demo flow (must be flawless):** Široki → map → tap stall → menu → Plati → vendor screen "Plaćeno ✓" with split + Basescan link.

## 3. Stack

- Next.js (App Router, TypeScript), Tailwind, shadcn/ui, lucide-react icons
- framer-motion for all success/loading/fake animations
- PWA: `app/manifest.ts` + icons; deployed on Vercel (HTTPS needed for camera)
- Static content in `/data/*.ts` (no database)
- thirdweb SDK v5 for login + user wallet (`inAppWallet`, Google, `smartAccount: { chain: baseSepolia, sponsorGas: true }`)
- viem on the server (API routes) with `SERVER_PRIVATE_KEY` for minting and check-in
- QR: `qrcode.react` (show), `@yudiel/react-qr-scanner` (scan)
- Client state: React context + localStorage (demo state, fake history)

Env:
```
NEXT_PUBLIC_THIRDWEB_CLIENT_ID=
THIRDWEB_SECRET_KEY=
SERVER_PRIVATE_KEY=
NEXT_PUBLIC_FAIRKM_ADDRESS=
NEXT_PUBLIC_FESTIVALPAY_ADDRESS=
NEXT_PUBLIC_FAIRTICKET_ADDRESS=
```
ABIs are in `/abi/*.json` (from the Web3 teammate).

## 4. Routes

| Route | Who | What |
|---|---|---|
| `/` | visitor | Balance + top-up on top; tabs **Sada** / **Uskoro**; festival cards |
| `/f/[slug]` | visitor | Festival hub: hero, date, place, sponsor banner, tabs only for enabled modules |
| `/f/[slug]/map` | visitor | SVG venue map; tap stall → bottom sheet: name, menu, sponsor badge, **Plati ovdje** |
| `/f/[slug]/program` | visitor | Schedule, reminder toggle (fake toast) |
| `/f/[slug]/info` | visitor | Info, dress code; Mladifest: language switcher HR/EN/IT/DE/PL |
| `/wallet` | visitor | Balance, top-up (fake Apple/Google Pay sheet), **Plati** (scanner), history, **Vrati ostatak** |
| `/tickets` | visitor | Buy ticket, my tickets with QR that refreshes every 30 s |
| `/vendor/[vendorId]` | vendor (tablet) | Enter amount → QR; waits → big green "Plaćeno ✓" + split |
| `/scan` | gate | Scan ticket QR → green or red full screen |
| `/admin/[slug]` | organizer | Sales per stall, split totals, lock status (static numbers OK) |

UI language Croatian. Bottom nav: Početna · Novčanik · Ulaznice.

## 5. Data model (`/data`)

```ts
type Module = 'map' | 'vendors' | 'wallet' | 'pay' | 'tickets' | 'program' | 'info' | 'multilingual' | 'sponsors';

type Festival = {
  slug: string; name: string; status: 'now' | 'upcoming';
  dateFrom: string; dateTo: string; location: string;
  heroImage: string; modules: Module[];
  sponsor?: { name: string; logo: string; offer?: string };
  ticketTypes?: { id: number; name: string; priceKM: number; maxResaleKM: number }[];
};

type Vendor = {
  id: number;            // = vendorId registered in FestivalPay
  festivalSlug: string; name: string; category: 'food' | 'drink' | 'merch';
  mapPos: { x: number; y: number; w: number; h: number }; // SVG coords
  wallet: `0x${string}`; sponsored?: boolean;
  menu: { name: string; priceKM: number }[];
};

type ProgramItem = { festivalSlug: string; start: string; end: string; title: Record<string, string>; stage?: string };
```

## 6. Contracts (already deployed by teammate on Base Sepolia, chainId 84532)

- **FairKM** (ERC-20, **2 decimals**: 5,00 KM = `500`): `mint(to, amount)` server only; `burn(amount)` by user; `balanceOf`, `approve`
- **FestivalPay**: `pay(vendorId, amount, orderId)` where `orderId` is `bytes32` = `keccak256(toBytes("order-xyz"))`; emits `Payment(payer, vendorId, amount, vendorPart, organizerPart, orderId)`; only works after organizer `lock()` (done by teammate)
- **FairTicket** (ERC-721): `mint(to, typeId)` server only; `checkIn(tokenId)` server only, reverts if used; `ownerOf`, `checkedIn`

User must approve once: `FairKM.approve(FestivalPay, maxUint256)` (sponsored, silently on first login).

## 7. Flows

**Login**: thirdweb Google login. On first login: silently send approve tx, then auto top-up 20 KM welcome balance via `/api/topup`.

**Top-up**: fake Apple Pay / Google Pay bottom sheet with animation (1.5 s) → `POST /api/topup {address, amountKM}` → server mints FairKM → balance refreshes.

**Pay at stall**:
1. Vendor tablet: amount keypad → QR `{"t":"pay","vendorId":3,"amount":500,"orderId":"order-ab12cd"}`.
2. Visitor scans → confirm sheet "Plati 5,00 KM — Hercegovačko pivo?" → `FestivalPay.pay(3, 500, keccak256(orderId))` (sponsored).
3. Visitor: success animation + Basescan link. Vendor tablet polls `Payment` events for that orderId every 2 s → big green "Plaćeno ✓", shows "Vama 4,50 KM · Organizator 0,50 KM".

**Ticket**: buy → fake card sheet → `POST /api/tickets/buy` → server mints. Ticket screen shows QR `{"t":"tkt","tokenId":7,"ts":<unix>}` regenerated every 30 s with a visible countdown ring. `/scan` → `POST /api/checkin {tokenId, ts}` → server rejects if `now - ts > 30` (screenshot) or `checkedIn` → else calls `checkIn` → green screen.

**Refund**: "Vrati ostatak" → user calls `burn(balance)` → animation "X KM vraćeno na tvoju karticu".

## 8. Real vs fake

| REAL on Base Sepolia (worth it) | FAKE (animation + local state) |
|---|---|
| Pay + revenue split + Basescan link | Apple Pay / Google Pay sheet |
| Top-up mint (server) | Offline payment (see demo panel) |
| Ticket mint + check-in | Push notifications (in-app toasts) |
| Lock (shown live in Remix by teammate) | Resale, sponsor analytics, admin numbers |
| | Mladifest live translation (static texts + "Slušaj prijevod" fake audio player) |
| | Fiscal receipt (just a number) |

**Fallbacks if real breaks (decide at 15:00 / 17:30):**
- thirdweb login fails → "Nastavi kao demo korisnik" button with a fixed address; server sends txs.
- Sponsored user tx fails → `/api/pay` route where the server sends `pay` itself; still a real Basescan link with the real split.
- Chain is slow on stage → show success immediately, link appears when confirmed.

## 9. Demo panel (hidden)

Long-press the logo (or open `/?demo=1`) to show a small panel:
- **Offline način** toggle: wifi-off banner; payments go to a "Na čekanju" queue with a cloud icon; toggling back animates "Sinkronizirano ✓" for each queued payment.
- **Dodaj 50 KM** (instant top-up)
- **Reset demo** (clear localStorage, tickets, history)
- **Pošalji obavijest** (fake push toast, e.g. "Pivo X −20% sljedećih sat vremena")

## 10. Priorities and time boxes

| By | Must work |
|---|---|
| 13:00 | Home, festival hub, Široki map + stall sheet + menu (static data) |
| 15:00 | Login, balance, top-up (real or fallback) |
| 17:30 | Pay flow + vendor screen with split + Basescan link |
| 19:30 | Tickets + rotating QR + /scan, Mladifest multilingual |
| 20:00 | **Feature freeze.** Then demo panel polish, animations, bugfixes |

## 11. Design

- Mobile-first, big touch targets, one-handed in a crowd, high contrast for sunlight
- One accent color, rounded cards, smooth framer-motion transitions
- Every money action ends with a full-screen success animation
- Croatian copy, short and friendly
