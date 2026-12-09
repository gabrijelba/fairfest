import type { Abi } from "viem";
import { isAddress } from "viem";
import { baseSepolia } from "viem/chains";
import fairKmJson from "@/abi/FairKM.json";
import fairTicketJson from "@/abi/FairTicket.json";
import festivalPayJson from "@/abi/FestivalPay.json";
import { formatKM as formatKmAmount } from "@/lib/format";

/** Base Sepolia (chainId 84532). FairKM uses 2 decimals: 5,00 KM = 500. */
export const chain = baseSepolia;

export const fairKmAbi = fairKmJson as Abi;
export const festivalPayAbi = festivalPayJson as Abi;
export const fairTicketAbi = fairTicketJson as Abi;

function envAddress(value: string | undefined) {
  if (!value || !isAddress(value)) return null;
  return value;
}

export const addresses = {
  fairKm: envAddress(process.env.NEXT_PUBLIC_FAIRKM_ADDRESS),
  festivalPay: envAddress(process.env.NEXT_PUBLIC_FESTIVALPAY_ADDRESS),
  fairTicket: envAddress(process.env.NEXT_PUBLIC_FAIRTICKET_ADDRESS),
};

export const thirdwebClientId = process.env.NEXT_PUBLIC_THIRDWEB_CLIENT_ID || null;

/** Public env needed for Google login and contract calls. The server key stays in the API route. */
export function chainReady() {
  return Boolean(thirdwebClientId && addresses.fairKm && addresses.festivalPay && addresses.fairTicket);
}

/** One-time FairKM gift on a visitor's first login. */
export const WELCOME_KM = 20;

/** KM to FairKM cents. 5 → 500. */
export function toCents(km: number) {
  return Math.round(km * 100);
}

/** FairKM cents to Croatian KM. 500 → "5,00 KM". */
export function formatKM(cents: number) {
  return formatKmAmount(cents / 100);
}

export function basescanTxUrl(hash: string) {
  return `https://sepolia.basescan.org/tx/${hash}`;
}
