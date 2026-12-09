import { createThirdwebClient } from "thirdweb";
import { baseSepolia } from "thirdweb/chains";
import { inAppWallet } from "thirdweb/wallets";
import { thirdwebClientId } from "@/lib/contracts";

/** Thirdweb's Base Sepolia chain, used by the in-app smart account. */
export const thirdwebChain = baseSepolia;

export const client = thirdwebClientId ? createThirdwebClient({ clientId: thirdwebClientId }) : null;

/** Google login that spends from a sponsored smart account, not the signer EOA. */
export function festivalWallet() {
  return inAppWallet({
    smartAccount: {
      chain: baseSepolia,
      sponsorGas: true,
    },
  });
}
