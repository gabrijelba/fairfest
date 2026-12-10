/**
 * NFC bill. FairFest Terminal (Android app on the stall phone) emulates an NFC tag that holds
 * https://<host>/wallet?nfc=<vendorId>-<cents>-<orderId>. It is the same bill as in the stall QR code.
 */
export type NfcBill = { vendorId: number; amount: number; orderId: string };

export function parseNfcBill(raw: string | null | undefined): NfcBill | null {
  const match = /^(\d{1,4})-(\d{1,7})-(order-[0-9a-f]{6,32})$/.exec(raw ?? "");
  if (!match) return null;
  const vendorId = Number(match[1]);
  const amount = Number(match[2]);
  if (vendorId <= 0 || amount <= 0 || amount > 1_000_000) return null;
  return { vendorId, amount, orderId: match[3] };
}

type NdefRecord = { recordType: string; data?: DataView };
type NdefReadingEvent = Event & { message: { records: NdefRecord[] } };
type NdefReader = EventTarget & { scan(options?: { signal?: AbortSignal }): Promise<void> };

/** Web NFC exists only in Chrome on Android, on HTTPS. */
export function nfcSupported() {
  return typeof window !== "undefined" && "NDEFReader" in window;
}

/** True when the visitor has already allowed NFC here. Only then may scanNfc() start without a tap. */
export async function nfcGranted() {
  try {
    const status = await navigator.permissions.query({ name: "nfc" as PermissionName });
    return status.state === "granted";
  } catch {
    return false;
  }
}

/** Must be called straight from a tap, unless nfcGranted(). Keeps reading until the signal is aborted. */
export async function scanNfc(signal: AbortSignal, onBill: (bill: NfcBill) => void, onUnreadable: () => void) {
  const Reader = (window as unknown as { NDEFReader: new () => NdefReader }).NDEFReader;
  const reader = new Reader();
  reader.addEventListener("readingerror", onUnreadable, { signal });
  reader.addEventListener(
    "reading",
    (event) => {
      for (const record of (event as NdefReadingEvent).message.records) {
        if (record.recordType !== "url" || !record.data) continue;
        try {
          const bill = parseNfcBill(new URL(new TextDecoder().decode(record.data)).searchParams.get("nfc"));
          if (bill) return onBill(bill);
        } catch {
          // Not a URL. The next record may be.
        }
      }
      onUnreadable();
    },
    { signal },
  );
  await reader.scan({ signal });
}
