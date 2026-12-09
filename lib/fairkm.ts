import { createPublicClient, http } from "viem";
import { addresses, chain, fairKmAbi } from "@/lib/contracts";

const publicClient = createPublicClient({
  chain,
  transport: http(),
});

/** FairKM.balanceOf, in cents. */
export async function readFairKmBalance(account: `0x${string}`) {
  if (!addresses.fairKm) return 0;
  const balance = await publicClient.readContract({
    address: addresses.fairKm,
    abi: fairKmAbi,
    functionName: "balanceOf",
    args: [account],
  });
  return Number(balance);
}

/** FairKM.allowance(owner, spender). Approvals are set once at setup and never shrink. */
export async function readFairKmAllowance(owner: `0x${string}`, spender: `0x${string}`) {
  if (!addresses.fairKm) return BigInt(0);
  const allowance = await publicClient.readContract({
    address: addresses.fairKm,
    abi: fairKmAbi,
    functionName: "allowance",
    args: [owner, spender],
  });
  return allowance as bigint;
}
