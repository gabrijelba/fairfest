import { maxUint256 } from "viem";
import { getContract, prepareContractCall, sendAndConfirmTransaction } from "thirdweb";
import type { Account } from "thirdweb/wallets";
import { addresses, chainReady, fairKmAbi } from "@/lib/contracts";
import { txErrorMessage } from "@/lib/errors";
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

/** First login: silent allowance for pay and tickets, then the 20 KM welcome mint. */
export async function setupAccount(account: Account) {
  if (!chainReady() || !addresses.festivalPay || !addresses.fairTicket) return;
  if (accountIsReady(account.address)) return;

  await approve(account, addresses.festivalPay);
  await approve(account, addresses.fairTicket);

  const response = await fetch("/api/topup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ address: account.address, amountKM: 20 }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : txErrorMessage());

  localStorage.setItem(setupKey(account.address), "1");
}
