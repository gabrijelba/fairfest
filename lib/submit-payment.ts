import { getContract, prepareContractCall, sendAndConfirmTransaction } from "thirdweb";
import type { Account } from "thirdweb/wallets";
import { keccak256, toBytes } from "viem";
import { addresses, festivalPayAbi } from "@/lib/contracts";
import { readDemoSession } from "@/lib/demo-wallet";
import { txErrorMessage } from "@/lib/errors";
import { readFairKmBalance } from "@/lib/fairkm";
import { client, thirdwebChain } from "@/lib/thirdweb";

const UNKNOWN_TX_ERROR = "Nešto je pošlo po zlu, pokušaj ponovno";

type WalletStatus = "logged-out" | "demo" | "account";

export type PaymentDraft = {
  vendorId: number;
  amount: number;
  orderId: string;
};

/** Sponsored visitor payment. A known contract failure never falls back to the server. */
export async function submitFestivalPayment(input: {
  draft: PaymentDraft;
  status: WalletStatus;
  account: Account | undefined;
  /** Demo visitors have no thirdweb account. Their fixed address is what the server pays for. */
  payerAddress?: `0x${string}` | null;
  deductDemo: (cents: number) => void;
  refreshBalance: () => Promise<void>;
}): Promise<`0x${string}` | null> {
  let paidHash: `0x${string}` | null = null;
  const payer = (
    input.status === "account" ? input.account?.address ?? input.payerAddress : input.payerAddress ?? input.account?.address
  ) as `0x${string}` | undefined;

  if (input.status === "demo") {
    // The demo balance lives on this phone: check it before the server sends anything on-chain.
    const session = readDemoSession();
    if (!session || session.cents < input.draft.amount) {
      throw new Error("Nemaš dovoljno sredstava");
    }
  }

  if (input.status === "account" && payer) {
    const balance = await readFairKmBalance(payer);
    if (balance < input.draft.amount) {
      throw new Error("Nemaš dovoljno sredstava");
    }
  }

  if (input.status === "account" && input.account && payer && client && addresses.festivalPay) {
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
      const message = txErrorMessage(caught);
      if (message !== UNKNOWN_TX_ERROR) {
        throw new Error(message);
      }
      paidHash = await payWithServer(input.draft, payer);
    }
  } else {
    try {
      if (!payer) throw new Error(txErrorMessage());
      paidHash = await payWithServer(input.draft, payer);
    } catch (caught) {
      if (input.status !== "demo") throw caught;
      paidHash = null;
    }
    if (input.status === "demo") input.deductDemo(input.draft.amount);
  }
  if (input.status === "account") void input.refreshBalance();
  return paidHash;
}

async function payWithServer(draft: PaymentDraft, payer: `0x${string}`) {
  const response = await fetch("/api/pay", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      vendorId: draft.vendorId,
      amount: draft.amount,
      orderId: draft.orderId,
      payer,
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || typeof data.hash !== "string") {
    throw new Error(typeof data.error === "string" ? data.error : txErrorMessage());
  }
  return data.hash as `0x${string}`;
}
