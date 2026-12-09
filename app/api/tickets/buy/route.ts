import { createPublicClient, createWalletClient, decodeEventLog, http, isAddress, keccak256, parseAbiItem, toBytes } from "viem";
import { chain, fairTicketAbi } from "@/lib/contracts";
import { txErrorMessage } from "@/lib/errors";
import { nextDemoTokenId, ticketSigner } from "@/lib/ticket-demo";
import { findTicketType } from "@/lib/tickets";

const ticketMintedEvent = parseAbiItem(
  "event TicketMinted(uint256 indexed tokenId, address indexed to, uint256 indexed typeId)",
);
const ticketMintedTopic = keccak256(toBytes("TicketMinted(uint256,address,uint256)"));

function tokenIdFromLogs(
  logs: readonly { address: string; data: string; topics: readonly string[] }[],
  ticket: string,
) {
  for (const log of logs) {
    if (log.address.toLowerCase() !== ticket.toLowerCase()) continue;
    if (log.topics[0] !== ticketMintedTopic || !log.topics[1]) continue;
    try {
      const decoded = decodeEventLog({
        abi: [ticketMintedEvent],
        data: log.data as `0x${string}`,
        topics: log.topics as [`0x${string}`, ...`0x${string}`[]],
      });
      const tokenId = Number(decoded.args.tokenId);
      if (Number.isSafeInteger(tokenId) && tokenId > 0) return tokenId;
    } catch {
      try {
        const tokenId = Number(BigInt(log.topics[1]));
        if (Number.isSafeInteger(tokenId) && tokenId > 0) return tokenId;
      } catch {
        continue;
      }
    }
  }
  return null;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const address = body?.address;
  const typeId = typeof body?.typeId === "number" ? body.typeId : Number(body?.typeId);
  if (!isAddress(address) || !Number.isSafeInteger(typeId) || !findTicketType(typeId)) {
    return Response.json({ error: "Neispravan zahtjev." }, { status: 400 });
  }

  const signer = ticketSigner();
  if (!signer) {
    return Response.json({ tokenId: nextDemoTokenId(), hash: null });
  }

  try {
    const transport = http();
    const publicClient = createPublicClient({ chain, transport });
    const walletClient = createWalletClient({ account: signer.account, chain, transport });
    const hash = await walletClient.writeContract({
      address: signer.ticket,
      abi: fairTicketAbi,
      functionName: "mint",
      args: [address, BigInt(typeId)],
    });
    const receipt = await publicClient.waitForTransactionReceipt({ hash, timeout: 45_000 });
    if (receipt.status !== "success") {
      return Response.json({ error: txErrorMessage() }, { status: 500 });
    }
    const tokenId = tokenIdFromLogs(receipt.logs, signer.ticket);
    if (tokenId === null) {
      return Response.json({ error: txErrorMessage() }, { status: 500 });
    }
    return Response.json({ tokenId, hash });
  } catch (error) {
    console.error("ticket mint failed", error);
    return Response.json({ error: txErrorMessage(error) }, { status: 500 });
  }
}
