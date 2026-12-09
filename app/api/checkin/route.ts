import { createPublicClient, createWalletClient, http } from "viem";
import { chain, fairTicketAbi } from "@/lib/contracts";
import { txErrorMessage } from "@/lib/errors";
import { demoCheckedInSet, ticketSigner } from "@/lib/ticket-demo";
import { qrIsExpired, readTicketCheckIn } from "@/lib/tickets";

const EXPIRED_TICKET = "Ulaznica je istekla, osvježi QR";
const USED_TICKET = txErrorMessage("AlreadyCheckedIn");

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const ticket = readTicketCheckIn(body);
  if (!ticket) {
    return Response.json({ error: "Neispravan QR." }, { status: 400 });
  }

  const now = Math.floor(Date.now() / 1000);
  if (qrIsExpired(ticket.ts, now)) {
    return Response.json({ error: EXPIRED_TICKET }, { status: 409 });
  }

  const signer = ticketSigner();
  if (!signer) {
    const used = demoCheckedInSet();
    if (used.has(ticket.tokenId)) {
      return Response.json({ error: USED_TICKET }, { status: 409 });
    }
    used.add(ticket.tokenId);
    return Response.json({ hash: null });
  }

  try {
    const transport = http();
    const publicClient = createPublicClient({ chain, transport });
    const already = await publicClient.readContract({
      address: signer.ticket,
      abi: fairTicketAbi,
      functionName: "checkedIn",
      args: [BigInt(ticket.tokenId)],
    });
    if (already) {
      return Response.json({ error: USED_TICKET }, { status: 409 });
    }

    const walletClient = createWalletClient({ account: signer.account, chain, transport });
    const hash = await walletClient.writeContract({
      address: signer.ticket,
      abi: fairTicketAbi,
      functionName: "checkIn",
      args: [BigInt(ticket.tokenId)],
    });
    const receipt = await publicClient.waitForTransactionReceipt({ hash, timeout: 45_000 });
    if (receipt.status !== "success") {
      return Response.json({ error: txErrorMessage() }, { status: 500 });
    }
    return Response.json({ hash });
  } catch (error) {
    console.error("checkin failed", error);
    const message = txErrorMessage(error);
    return Response.json({ error: message }, { status: message === USED_TICKET ? 409 : 500 });
  }
}
