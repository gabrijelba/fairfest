import { getContract, prepareContractCall, sendAndConfirmTransaction } from "thirdweb";
import type { Account } from "thirdweb/wallets";
import { keccak256, toBytes } from "viem";
import { addresses, festivalPayAbi } from "@/lib/contracts";
import { txErrorMessage } from "@/lib/errors";
import { client, thirdwebChain } from "@/lib/thirdweb";

type WalletStatus = "logged-out" | "demo" | "account";

export type PaymentDraft = {
  vendorId: number;
  amount: number;
  orderId: string;
};

/** The same send the wallet uses for "Plati": sponsored pay, then the server route, then the demo balance. */
export async function submitFestivalPayment(input: {
  draft: PaymentDraft;
  status: WalletStatus;
  account: Account | undefined;
  deductDemo: (cents: number) => void;
  refreshBalance: () => Promise<void>;
}): Promise<`0x${string}` | null> {
  let paidHash: `0x${string}` | null = null;
  if (input.status === "account" && input.account && client && addresses.festivalPay) {
    try {
      const contract = getContract({
        client,
        chain: thirdwebChain,
        address: addresses.festivalPay,
        abi: festivalPayAbi,
      });
      const transaction = prepareContractCall({
        contract,
        method: "function pay(uint256 vendorId, uint256 amount, bytes32 orderId)",
        params: [BigInt(input.draft.vendorId), BigInt(input.draft.amount), keccak256(toBytes(input.draft.orderId))],
      });
      const receipt = await sendAndConfirmTransaction({ account: input.account, transaction });
      paidHash = receipt.transactionHash;
    } catch (caught) {
      console.error("sponsored pay failed", caught);
      paidHash = await payWithServer(input.draft);
    }
  } else {
    try {
      paidHash = await payWithServer(input.draft);
    } catch (caught) {
      if (input.status !== "demo") throw caught;
      paidHash = null;
    }
    if (input.status === "demo") input.deductDemo(input.draft.amount);
  }
  if (input.status === "account") void input.refreshBalance();
  return paidHash;
}

async function payWithServer(draft: PaymentDraft) {
  const response = await fetch("/api/pay", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ vendorId: draft.vendorId, amount: draft.amount, orderId: draft.orderId }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || typeof data.hash !== "string") {
    throw new Error(typeof data.error === "string" ? data.error : txErrorMessage());
  }
  return data.hash as `0x${string}`;
}
