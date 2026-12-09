import { createPublicClient, createWalletClient, http, isAddress, keccak256, maxUint256, toBytes } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { addresses, chain, fairKmAbi, festivalPayAbi } from "@/lib/contracts";
import { DEMO_ADDRESS } from "@/lib/demo-wallet";
import { txErrorMessage } from "@/lib/errors";

/** amount is FairKM cents (5,00 KM = 500). orderId is hashed as keccak256(utf8 bytes). */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const payer = body?.payer;
  const vendorId = Number(body?.vendorId);
  const amount = Number(body?.amount);
  const orderId = typeof body?.orderId === "string" ? body.orderId.trim() : "";

  if (
    !isAddress(payer) ||
    !Number.isInteger(vendorId) ||
    vendorId <= 0 ||
    !Number.isInteger(amount) ||
    amount <= 0 ||
    amount > 1_000_000 ||
    orderId.length === 0 ||
    orderId.length > 64
  ) {
    return Response.json({ error: "Neispravan zahtjev." }, { status: 400 });
  }

  const privateKey = process.env.SERVER_PRIVATE_KEY;
  const token = addresses.fairKm;
  const festivalPay = addresses.festivalPay;
  if (!privateKey || !token || !festivalPay) {
    return Response.json({ error: "Plaćanje nije postavljeno." }, { status: 503 });
  }

  try {
    const account = privateKeyToAccount(
      privateKey.startsWith("0x") ? (privateKey as `0x${string}`) : `0x${privateKey}`,
    );
    const transport = http();
    const publicClient = createPublicClient({ chain, transport });
    const walletClient = createWalletClient({ account, chain, transport });
    const value = BigInt(amount);
    const held = (await publicClient.readContract({
      address: token,
      abi: fairKmAbi,
      functionName: "balanceOf",
      args: [payer],
    })) as bigint;
    // A real visitor must already hold the amount. The demo visitor's balance is on this phone,
    // and the server still sends the payment so the tablet and Basescan link are real.
    if (held < value && payer.toLowerCase() !== DEMO_ADDRESS) {
      return Response.json({ error: "Nemaš dovoljno sredstava" }, { status: 402 });
    }

    // Stage fallback when sponsored gas never lands. Do not burn the visitor.
    // Mint only this charge, which they already hold.
    const mintHash = await walletClient.writeContract({
      address: token,
      abi: fairKmAbi,
      functionName: "mint",
      args: [account.address, value],
    });
    const [mintReceipt, allowance] = await Promise.all([
      publicClient.waitForTransactionReceipt({ hash: mintHash }),
      publicClient.readContract({
        address: token,
        abi: fairKmAbi,
        functionName: "allowance",
        args: [account.address, festivalPay],
      }),
    ]);
    if (mintReceipt.status !== "success") {
      return Response.json({ error: txErrorMessage() }, { status: 500 });
    }

    if ((allowance as bigint) < value) {
      const approveHash = await walletClient.writeContract({
        address: token,
        abi: fairKmAbi,
        functionName: "approve",
        args: [festivalPay, maxUint256],
      });
      const approveReceipt = await publicClient.waitForTransactionReceipt({ hash: approveHash });
      if (approveReceipt.status !== "success") {
        return Response.json({ error: txErrorMessage() }, { status: 500 });
      }
    }

    const hash = await walletClient.writeContract({
      address: festivalPay,
      abi: festivalPayAbi,
      functionName: "pay",
      args: [BigInt(vendorId), value, keccak256(toBytes(orderId))],
    });
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") {
      return Response.json({ error: txErrorMessage() }, { status: 500 });
    }
    return Response.json({ hash });
  } catch (error) {
    console.error("pay failed", error);
    return Response.json({ error: txErrorMessage(error) }, { status: 500 });
  }
}
