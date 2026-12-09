import { maxUint256 } from "viem";
import { getContract, prepareContractCall, sendAndConfirmTransaction } from "thirdweb";
import type { Account } from "thirdweb/wallets";
import { addresses, chainReady, fairKmAbi } from "@/lib/contracts";
import { txErrorMessage } from "@/lib/errors";
import { readFairKmAllowance } from "@/lib/fairkm";
import { client, thirdwebChain } from "@/lib/thirdweb";

function setupKey(address: string) {
  return `fairfest-setup:${address.toLowerCase()}`;
}

export function accountIsReady(address: string) {
  return localStorage.getItem(setupKey(address)) === "1";
}

async function approve(account: Account, spender: `0x${string}`) {
  if (!client || !addresses.fairKm) throw new Error("Nadoplata nije postavljena.");
  const contract = getContract({
    client,
    chain: thirdwebChain,
    address: addresses.fairKm,
    abi: fairKmAbi,
  });
  const transaction = prepareContractCall({
    contract,
    method: "function approve(address spender, uint256 value) returns (bool)",
    params: [spender, maxUint256],
  });
  await sendAndConfirmTransaction({ account, transaction });
}

/** Server pays the 20 KM gift only while FestivalPay has no allowance, so at most once per wallet. */
async function claimWelcome(address: string) {
  const response = await fetch("/api/topup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ address, welcome: true }),
  });
  const data = await response.json().catch(() => ({}));
  if (response.status === 409 && data.alreadyWelcomed === true) return;
  if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : txErrorMessage());
}

/**
 * First login: the 20 KM welcome mint, then silent allowances for pay and tickets.
 * The local flag only skips work; the chain decides what is still missing, so a demo
 * reset or a second phone never pays the welcome gift again.
 */
export async function setupAccount(account: Account) {
  if (!chainReady() || !addresses.festivalPay || !addresses.fairTicket) return;
  if (accountIsReady(account.address)) return;

  const owner = account.address as `0x${string}`;
  const [payAllowance, ticketAllowance] = await Promise.all([
    readFairKmAllowance(owner, addresses.festivalPay),
    readFairKmAllowance(owner, addresses.fairTicket),
  ]);

  // Welcome must come before the FestivalPay approval, which is what marks it as paid.
  if (payAllowance === BigInt(0)) {
    await claimWelcome(owner);
    await approve(account, addresses.festivalPay);
  }
  if (ticketAllowance === BigInt(0)) await approve(account, addresses.fairTicket);

  localStorage.setItem(setupKey(account.address), "1");
}
