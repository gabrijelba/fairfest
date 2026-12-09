import { BaseError, ContractFunctionRevertedError, RawContractError, toFunctionSelector } from "viem";

const messages = {
  OrderAlreadyPaid: "Ova narudžba je već plaćena",
  NotLocked: "Plaćanje još nije otvoreno",
  UnknownVendor: "Nepoznata kućica",
  ERC20InsufficientBalance: "Nemaš dovoljno sredstava",
  AlreadyCheckedIn: "Ulaznica je već iskorištena",
  PriceAboveCap: "Cijena je iznad dopuštene",
  TransfersDisabled: "Ulaznica se može prenijeti samo kroz preprodaju",
} as const;

const DEFAULT_TX_ERROR = "Nešto je pošlo po zlu, pokušaj ponovno";

const signatures: Record<keyof typeof messages, string> = {
  OrderAlreadyPaid: "OrderAlreadyPaid()",
  NotLocked: "NotLocked()",
  UnknownVendor: "UnknownVendor()",
  ERC20InsufficientBalance: "ERC20InsufficientBalance(address,uint256,uint256)",
  AlreadyCheckedIn: "AlreadyCheckedIn()",
  PriceAboveCap: "PriceAboveCap()",
  TransfersDisabled: "TransfersDisabled()",
};

const selectorToName = new Map<string, keyof typeof messages>(
  (Object.keys(signatures) as (keyof typeof messages)[]).map((name) => [
    toFunctionSelector(signatures[name]).toLowerCase(),
    name,
  ]),
);

const namePattern = new RegExp(`\\b(${Object.keys(messages).join("|")})\\b`);

function knownName(value: string): keyof typeof messages | null {
  return value in messages ? (value as keyof typeof messages) : null;
}

function nameInText(text: string) {
  const named = text.match(namePattern);
  if (named?.[1]) {
    const name = knownName(named[1]);
    if (name) return name;
  }
  const selectors = text.toLowerCase().match(/0x[0-9a-f]{8}/g);
  if (!selectors) return null;
  for (const selector of selectors) {
    const name = selectorToName.get(selector);
    if (name) return name;
  }
  return null;
}

function nameFromValue(value: object) {
  if ("data" in value && value.data && typeof value.data === "object" && "errorName" in value.data) {
    const errorName = value.data.errorName;
    if (typeof errorName === "string") {
      const name = knownName(errorName);
      if (name) return name;
    }
  }
  if (value instanceof ContractFunctionRevertedError && value.signature) {
    const name = selectorToName.get(value.signature.toLowerCase());
    if (name) return name;
  }
  if (value instanceof BaseError) {
    const raw = value.walk((item) => item instanceof RawContractError);
    if (raw instanceof RawContractError) {
      const data = typeof raw.data === "string" ? raw.data : raw.data?.data;
      if (typeof data === "string") {
        const name = selectorToName.get(data.slice(0, 10).toLowerCase());
        if (name) return name;
      }
    }
  }
  const text = [
    "message" in value && typeof value.message === "string" ? value.message : "",
    "shortMessage" in value && typeof value.shortMessage === "string" ? value.shortMessage : "",
    "reason" in value && typeof value.reason === "string" ? value.reason : "",
  ].join("\n");
  return nameInText(text);
}

/** Croatian copy for a contract revert. Unknown failures use the shared default. */
export function txErrorMessage(error?: unknown) {
  if (typeof error === "string") {
    const name = knownName(error);
    if (name) return messages[name];
  }

  const seen = new Set<unknown>();
  let current: unknown = error;
  while (current && typeof current === "object" && !seen.has(current)) {
    seen.add(current);
    const name = nameFromValue(current);
    if (name) return messages[name];
    current = "cause" in current ? current.cause : undefined;
  }
  return DEFAULT_TX_ERROR;
}
