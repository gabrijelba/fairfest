import { createPublicClient, createWalletClient, http, isAddress } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { addresses, chain, fairKmAbi, toCents, WELCOME_KM } from "@/lib/contracts";
import { txErrorMessage } from "@/lib/errors";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const address = body?.address;
  // The welcome gift has a fixed amount; the client cannot choose it.
  const welcome = body?.welcome === true;
  const amountKM = welcome ? WELCOME_KM : Number(body?.amountKM);

  if (!isAddress(address) || !Number.isFinite(amountKM) || amountKM <= 0 || amountKM > 500) {
    return Response.json({ error: "Neispravan zahtjev." }, { status: 400 });
  }

  const privateKey = process.env.SERVER_PRIVATE_KEY;
  const token = addresses.fairKm;
  if (!privateKey || !token) {
    return Response.json({ error: "Nadoplata nije postavljena." }, { status: 503 });
  }

  const publicClient = createPublicClient({ chain, transport: http() });

  if (welcome) {
    if (!addresses.festivalPay) {
      return Response.json({ error: "Nadoplata nije postavljena." }, { status: 503 });
    }
    // No database: the visitor approves FestivalPay right after the welcome gift and that
    // approval never shrinks, so an existing allowance means the gift was already paid.
    try {
      const allowance = (await publicClient.readContract({
        address: token,
        abi: fairKmAbi,
        functionName: "allowance",
        args: [address, addresses.festivalPay],
      })) as bigint;
      if (allowance > BigInt(0)) {
        return Response.json({ error: "Dobrodošlica je već isplaćena.", alreadyWelcomed: true }, { status: 409 });
      }
    } catch (error) {
      console.error("welcome check failed", error);
      return Response.json({ error: txErrorMessage(error) }, { status: 502 });
    }
  }

  try {
    const account = privateKeyToAccount(privateKey.startsWith("0x") ? (privateKey as `0x${string}`) : `0x${privateKey}`);
    const walletClient = createWalletClient({
      account,
      chain,
      transport: http(),
    });
    const hash = await walletClient.writeContract({
      address: token,
      abi: fairKmAbi,
      functionName: "mint",
      args: [address, BigInt(toCents(amountKM))],
    });
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") {
      return Response.json({ error: txErrorMessage() }, { status: 500 });
    }
    return Response.json({ hash });
  } catch (error) {
    console.error("topup failed", error);
    return Response.json({ error: txErrorMessage(error) }, { status: 500 });
  }
}
