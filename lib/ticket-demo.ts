import { privateKeyToAccount } from "viem/accounts";
import { addresses } from "@/lib/contracts";

/**
 * Stage fallback when SERVER_PRIVATE_KEY or the ticket address is missing.
 * Check-in still rejects a stale QR and a second entry, in this process only.
 */
const memory = globalThis as typeof globalThis & {
  __fairfestDemoCheckedIn?: Set<number>;
  __fairfestDemoNextTicket?: number;
};

export function serverAccount() {
  const privateKey = process.env.SERVER_PRIVATE_KEY;
  if (!privateKey) return null;
  const key = privateKey.startsWith("0x") ? privateKey : `0x${privateKey}`;
  if (!/^0x[0-9a-fA-F]{64}$/.test(key)) return null;
  return privateKeyToAccount(key as `0x${string}`);
}

export function ticketSigner() {
  const account = serverAccount();
  const ticket = addresses.fairTicket;
  if (!account || !ticket) return null;
  return { account, ticket };
}

export function demoCheckedInSet() {
  memory.__fairfestDemoCheckedIn ??= new Set<number>();
  return memory.__fairfestDemoCheckedIn;
}

export function nextDemoTokenId() {
  const next = (memory.__fairfestDemoNextTicket ?? 0) + 1;
  memory.__fairfestDemoNextTicket = next;
  return next;
}
