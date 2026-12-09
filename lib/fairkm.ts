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
