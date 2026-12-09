/**
 * Visitor profile, kept on this phone per wallet address.
 * FairFest has no user database: the wallet address is the identity, so the
 * profile lives in localStorage next to tickets and payment history.
 */

export type UserProfile = {
  name: string;
  email: string;
  phone: string;
  /** Square avatar as a base64 data URL, or null for initials. */
  avatar: string | null;
  /** Google login email cached from thirdweb so it shows offline. Not user-editable. */
  accountEmail: string | null;
  updatedAt: number;
};

export type ProfileFields = Pick<UserProfile, "name" | "email" | "phone">;
export type ProfileErrors = Partial<Record<keyof ProfileFields, string>>;

export const NAME_MIN = 2;
export const NAME_MAX = 40;
export const EMAIL_MAX = 254;
export const PHONE_MAX = 20;
/** About 220 KB of base64. A 256 px WebP avatar is normally under 40 KB. */
export const AVATAR_MAX_CHARS = 300_000;

const PREFIX = "fairfest-profile:";
const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^\+?[0-9 ()./-]+$/;
const AVATAR_PATTERN = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;

const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; value: UserProfile | null }>();

function keyFor(address: string) {
  return `${PREFIX}${address.toLowerCase()}`;
}

function emit() {
  listeners.forEach((listener) => listener());
}

function onStorage(event: StorageEvent) {
  if (event.key === null || event.key.startsWith(PREFIX)) emit();
}

/** Also listens for edits from another tab of the PWA. */
export function subscribeProfiles(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1 && typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function isProfile(value: unknown): value is UserProfile {
  if (!value || typeof value !== "object") return false;
  const item = value as UserProfile;
  return (
    typeof item.name === "string" &&
    item.name.length <= NAME_MAX &&
    typeof item.email === "string" &&
    item.email.length <= EMAIL_MAX &&
    typeof item.phone === "string" &&
    item.phone.length <= PHONE_MAX &&
    (item.avatar === null || isAvatar(item.avatar)) &&
    (item.accountEmail === null || typeof item.accountEmail === "string") &&
    Number.isInteger(item.updatedAt)
  );
}

export function isAvatar(value: unknown): value is string {
  return typeof value === "string" && value.length <= AVATAR_MAX_CHARS && AVATAR_PATTERN.test(value);
}

/** Stable snapshot for useSyncExternalStore: same object until the stored JSON changes. */
export function readProfile(address: string | null): UserProfile | null {
  if (!address || typeof window === "undefined") return null;
  const key = keyFor(address);
  let raw: string | null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    raw = null;
  }
  const cached = cache.get(key);
  if (cached && cached.raw === raw) return cached.value;
  let value: UserProfile | null = null;
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      value = isProfile(parsed) ? parsed : null;
    } catch {
      value = null;
    }
  }
  cache.set(key, { raw, value });
  return value;
}

export function serverProfile() {
  return null;
}

export function emptyProfile(): UserProfile {
  return { name: "", email: "", phone: "", avatar: null, accountEmail: null, updatedAt: 0 };
}

export type SaveResult = { ok: true; profile: UserProfile } | { ok: false; error: string };

/** Merges the patch into the stored profile. Fails softly when storage is full or blocked. */
export function updateProfile(address: string, patch: Partial<Omit<UserProfile, "updatedAt">>): SaveResult {
  const next: UserProfile = { ...(readProfile(address) ?? emptyProfile()), ...patch, updatedAt: Date.now() };
  if (!isProfile(next)) return { ok: false, error: "Podaci profila nisu ispravni." };
  try {
    localStorage.setItem(keyFor(address), JSON.stringify(next));
  } catch {
    return { ok: false, error: "Nema mjesta za spremanje na ovom telefonu." };
  }
  emit();
  return { ok: true, profile: next };
}

/** Trims and checks the editable fields. Email and phone are optional. */
export function validateProfile(input: ProfileFields): { ok: true; value: ProfileFields } | { ok: false; errors: ProfileErrors } {
  const name = input.name.trim().replace(/\s+/g, " ");
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim().replace(/\s+/g, " ");
  const errors: ProfileErrors = {};

  if (name.length === 0) {
    errors.name = "Upiši ime.";
  } else if (name.length < NAME_MIN) {
    errors.name = `Ime mora imati barem ${NAME_MIN} znaka.`;
  } else if (name.length > NAME_MAX) {
    errors.name = `Ime može imati najviše ${NAME_MAX} znakova.`;
  } else if (!NAME_PATTERN.test(name)) {
    errors.name = "Ime smije sadržavati samo slova, razmak, crticu i apostrof.";
  }

  if (email.length > 0) {
    if (email.length > EMAIL_MAX || !EMAIL_PATTERN.test(email)) {
      errors.email = "Upiši ispravnu e-mail adresu, npr. ime@primjer.com.";
    }
  }

  if (phone.length > 0) {
    const digits = phone.replace(/\D/g, "").length;
    if (phone.length > PHONE_MAX || !PHONE_PATTERN.test(phone) || digits < 6 || digits > 15) {
      errors.phone = "Upiši ispravan broj, npr. +387 63 123 456.";
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { name, email, phone } };
}

/** "Ana Marić" → "AM". Falls back to the address tail so the avatar is never empty. */
export function initials(name: string, address: string | null) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length > 0) {
    const first = parts[0][0] ?? "";
    const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "";
    return (first + last).toUpperCase();
  }
  return address ? address.slice(-2).toUpperCase() : "?";
}

export function shortAddress(address: string) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}
