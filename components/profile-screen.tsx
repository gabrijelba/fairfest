"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { getUserEmail } from "thirdweb/wallets";
import { Camera, FfOffline, FfWallet, Loader2Icon, LogOut, Pencil, Trash, User } from "@/components/icons";
import { LoginSheet } from "@/components/login-sheet";
import { useWallet } from "@/components/wallet-provider";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { AvatarError, avatarFromFile } from "@/lib/avatar";
import { formatKM } from "@/lib/contracts";
import {
  emptyProfile,
  EMAIL_MAX,
  initials,
  NAME_MAX,
  PHONE_MAX,
  readProfile,
  serverProfile,
  shortAddress,
  subscribeProfiles,
  updateProfile,
  validateProfile,
  type ProfileErrors,
  type ProfileFields,
  type UserProfile,
} from "@/lib/profile";
import { client } from "@/lib/thirdweb";
import { useOnline } from "@/lib/use-online";
import { cn } from "@/lib/utils";

const focusRing = "focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring";
const cardClass = "rounded-3xl bg-card ring-1 ring-foreground/10";

export function ProfileScreen() {
  const wallet = useWallet();
  const online = useOnline();
  // Wait for the stored demo session and any saved Google session before deciding
  // the visitor is signed out, so returning users never see a login flash.
  const loading = !wallet.booted || (wallet.status === "logged-out" && wallet.restoring);

  return (
    <div className="flex flex-col gap-4 px-4 pt-6 pb-8">
      <header>
        <h1 className="text-3xl font-medium tracking-tight">Profil</h1>
        <p className="text-base text-muted-foreground">Tvoji podaci i prijava.</p>
      </header>

      {!online ? <OfflineNotice signedIn={wallet.status !== "logged-out"} /> : null}

      {loading ? (
        <ProfileSkeleton />
      ) : wallet.status === "logged-out" || !wallet.address ? (
        <SignedOut />
      ) : (
        <SignedIn key={wallet.address} address={wallet.address} online={online} />
      )}

      <LoginSheet />
    </div>
  );
}

function OfflineNotice({ signedIn }: { signedIn: boolean }) {
  return (
    <p role="status" className="flex items-start gap-2 rounded-2xl bg-muted px-4 py-3 text-sm text-foreground">
      <FfOffline size={20} className="mt-px shrink-0" aria-hidden />
      {signedIn
        ? "Nema mreže. Promjene profila spremaju se na ovaj telefon."
        : "Nema mreže. Prijava Googleom treba internet, demo radi i bez njega."}
    </p>
  );
}

function ProfileSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite" className="flex flex-col gap-4">
      <span className="sr-only">Učitavam profil…</span>
      <div className={cn(cardClass, "flex flex-col items-center gap-3 px-5 py-6")}>
        <div className="size-24 animate-pulse rounded-full bg-muted" />
        <div className="h-6 w-40 animate-pulse rounded-lg bg-muted" />
        <div className="h-4 w-28 animate-pulse rounded-lg bg-muted" />
      </div>
      <div className={cn(cardClass, "flex flex-col gap-4 p-5")}>
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex flex-col gap-2">
            <div className="h-3 w-16 animate-pulse rounded bg-muted" />
            <div className="h-5 w-48 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}

function SignedOut() {
  const wallet = useWallet();
  return (
    <section className={cn(cardClass, "flex flex-col items-center gap-4 px-5 py-8 text-center")}>
      <div className="flex size-20 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <User size={40} aria-hidden />
      </div>
      <div>
        <h2 className="text-xl font-medium tracking-tight">Nisi prijavljen</h2>
        <p className="mt-1 text-base text-muted-foreground">
          Prijavi se da urediš profil, vidiš novčanik i ulaznice.
        </p>
      </div>
      <button
        type="button"
        onClick={wallet.openLogin}
        className={cn(
          "flex h-14 w-full touch-manipulation items-center justify-center rounded-2xl bg-primary text-base font-medium text-primary-foreground",
          focusRing,
        )}
      >
        Prijavi se
      </button>
    </section>
  );
}

function useProfile(address: string) {
  return useSyncExternalStore(subscribeProfiles, () => readProfile(address), serverProfile);
}

function SignedIn({ address, online }: { address: `0x${string}`; online: boolean }) {
  const wallet = useWallet();
  const router = useRouter();
  const stored = useProfile(address);
  const profile = stored ?? emptyProfile();
  const [editing, setEditing] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const isAccount = wallet.status === "account";

  // Cache the Google email so the account row still shows it offline.
  useEffect(() => {
    if (!isAccount || !online || !client) return;
    let cancelled = false;
    getUserEmail({ client })
      .then((email) => {
        if (cancelled || !email || readProfile(address)?.accountEmail === email) return;
        updateProfile(address, { accountEmail: email });
      })
      .catch(() => {
        // Not critical: the row falls back to the cached value or hides.
      });
    return () => {
      cancelled = true;
    };
  }, [address, isAccount, online]);

  async function signOut() {
    await wallet.signOut();
    setConfirmSignOut(false);
    toast("Odjavljen si.");
    router.replace("/");
  }

  return (
    <>
      <AvatarCard address={address} profile={profile} isAccount={isAccount} />

      <section className={cn(cardClass, "p-5")} aria-labelledby="profile-details-title">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="profile-details-title" className="text-xl font-medium tracking-tight">
            Osobni podaci
          </h2>
          {!editing ? (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className={cn(
                "flex h-10 touch-manipulation items-center gap-1.5 rounded-xl bg-muted px-3 text-sm font-medium",
                focusRing,
              )}
            >
              <Pencil size={16} aria-hidden />
              Uredi
            </button>
          ) : null}
        </div>
        {editing ? (
          <ProfileForm
            address={address}
            profile={profile}
            defaultEmail={profile.accountEmail ?? ""}
            onDone={() => setEditing(false)}
          />
        ) : (
          <dl className="flex flex-col gap-4">
            <DetailRow label="Ime" value={profile.name} />
            <DetailRow label="E-mail" value={profile.email} />
            <DetailRow label="Telefon" value={profile.phone} />
          </dl>
        )}
      </section>

      <section className={cn(cardClass, "p-5")} aria-labelledby="profile-account-title">
        <h2 id="profile-account-title" className="mb-4 text-xl font-medium tracking-tight">
          Račun
        </h2>
        <dl className="flex flex-col gap-4">
          <DetailRow label="Prijava" value={isAccount ? "Google račun" : "Demo korisnik"} />
          {isAccount && profile.accountEmail ? <DetailRow label="Google e-mail" value={profile.accountEmail} /> : null}
          <DetailRow label="Adresa novčanika" value={shortAddress(address)} title={address} mono />
        </dl>
        <Link
          href="/wallet"
          className={cn(
            "mt-5 flex h-14 touch-manipulation items-center justify-between gap-3 rounded-2xl bg-muted px-4 text-base font-medium",
            focusRing,
          )}
        >
          <span className="flex items-center gap-2">
            <FfWallet size={22} aria-hidden />
            Stanje
          </span>
          <span className="tabular-nums">{formatKM(wallet.cents)}</span>
        </Link>
      </section>

      <button
        type="button"
        onClick={() => setConfirmSignOut(true)}
        className={cn(
          "flex h-14 w-full touch-manipulation items-center justify-center gap-2 rounded-2xl bg-destructive/10 text-base font-medium text-destructive",
          focusRing,
        )}
      >
        <LogOut size={20} aria-hidden />
        Odjavi se
      </button>

      <SignOutSheet
        open={confirmSignOut}
        isAccount={isAccount}
        onOpenChange={setConfirmSignOut}
        onConfirm={signOut}
      />
    </>
  );
}

function DetailRow({ label, value, title, mono }: { label: string; value: string; title?: string; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd
        title={title}
        className={cn("truncate text-base", value ? "text-foreground" : "text-muted-foreground", mono && "tabular-nums")}
      >
        {value || "Nije upisano"}
      </dd>
    </div>
  );
}

function AvatarCard({ address, profile, isAccount }: { address: string; profile: UserProfile; isAccount: boolean }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Reset so picking the same photo again still fires onChange.
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const avatar = await avatarFromFile(file);
      const result = updateProfile(address, { avatar });
      if (!result.ok) throw new AvatarError(result.error);
      toast("Fotografija je spremljena.");
    } catch (caught) {
      setError(caught instanceof AvatarError ? caught.message : "Fotografija nije spremljena. Pokušaj ponovno.");
    } finally {
      setBusy(false);
    }
  }

  function removeAvatar() {
    setError(null);
    const result = updateProfile(address, { avatar: null });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    toast("Fotografija je uklonjena.");
  }

  return (
    <section className={cn(cardClass, "flex flex-col items-center gap-3 px-5 py-6 text-center")}>
      <div className="relative">
        <div className="flex size-24 items-center justify-center overflow-hidden rounded-full bg-primary text-3xl font-medium text-primary-foreground">
          {profile.avatar ? (
            <img src={profile.avatar} alt="Tvoja profilna fotografija" className="size-full object-cover" />
          ) : (
            <span aria-hidden>{initials(profile.name, address)}</span>
          )}
          {busy ? (
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-foreground/50">
              <Loader2Icon className="size-8 animate-spin text-background" aria-hidden />
            </span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={busy}
          aria-label={profile.avatar ? "Promijeni fotografiju" : "Dodaj fotografiju"}
          className={cn(
            "absolute -right-1 -bottom-1 flex size-11 touch-manipulation items-center justify-center rounded-full bg-card text-foreground shadow-sm ring-1 ring-foreground/10 disabled:opacity-60",
            focusRing,
          )}
        >
          <Camera size={20} aria-hidden />
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => void onFile(event)}
        />
      </div>

      <div className="min-w-0 max-w-full">
        <p className="truncate text-2xl font-medium tracking-tight">{profile.name || "Bez imena"}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{isAccount ? "Google račun" : "Demo korisnik"}</p>
      </div>

      {profile.avatar ? (
        <button
          type="button"
          onClick={removeAvatar}
          disabled={busy}
          className={cn(
            "flex h-10 touch-manipulation items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-muted-foreground disabled:opacity-60",
            focusRing,
          )}
        >
          <Trash size={16} aria-hidden />
          Ukloni fotografiju
        </button>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}

function ProfileForm({
  address,
  profile,
  defaultEmail,
  onDone,
}: {
  address: string;
  profile: UserProfile;
  defaultEmail: string;
  onDone: () => void;
}) {
  const initial: ProfileFields = {
    name: profile.name,
    email: profile.email || defaultEmail,
    phone: profile.phone,
  };
  const [values, setValues] = useState<ProfileFields>(initial);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const dirty =
    values.name !== profile.name || values.email !== profile.email || values.phone !== profile.phone;

  function change(field: keyof ProfileFields, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    // Clear a field's error as soon as the visitor edits it.
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setFormError(null);
    const checked = validateProfile(values);
    if (!checked.ok) {
      setErrors(checked.errors);
      const first = (["name", "email", "phone"] as const).find((field) => checked.errors[field]);
      if (first) formRef.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setSaving(true);
    const result = updateProfile(address, checked.value);
    setSaving(false);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    toast("Profil je spremljen.");
    onDone();
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field
        name="name"
        label="Ime i prezime"
        value={values.name}
        error={errors.name}
        onChange={(value) => change("name", value)}
        autoComplete="name"
        maxLength={NAME_MAX}
        required
      />
      <Field
        name="email"
        label="E-mail"
        hint="Za račune i obavijesti festivala. Nije obavezno."
        type="email"
        inputMode="email"
        value={values.email}
        error={errors.email}
        onChange={(value) => change("email", value)}
        autoComplete="email"
        maxLength={EMAIL_MAX}
      />
      <Field
        name="phone"
        label="Telefon"
        hint="Nije obavezno."
        type="tel"
        inputMode="tel"
        value={values.phone}
        error={errors.phone}
        onChange={(value) => change("phone", value)}
        autoComplete="tel"
        maxLength={PHONE_MAX}
      />
      {formError ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {formError}
        </p>
      ) : null}
      <div className="flex gap-3 pt-1">
        <button
          type="button"
          onClick={onDone}
          disabled={saving}
          className={cn(
            "flex h-12 flex-1 touch-manipulation items-center justify-center rounded-2xl bg-muted text-base font-medium disabled:opacity-60",
            focusRing,
          )}
        >
          Odustani
        </button>
        <button
          type="submit"
          disabled={saving || (!dirty && profile.name.length > 0)}
          className={cn(
            "flex h-12 flex-1 touch-manipulation items-center justify-center rounded-2xl bg-primary text-base font-medium text-primary-foreground disabled:opacity-60",
            focusRing,
          )}
        >
          {saving ? "Spremam…" : "Spremi"}
        </button>
      </div>
    </form>
  );
}

function Field({
  name,
  label,
  hint,
  error,
  value,
  onChange,
  required,
  ...input
}: {
  name: keyof ProfileFields;
  label: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
} & Pick<React.ComponentProps<"input">, "type" | "inputMode" | "autoComplete" | "maxLength">) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {required ? <span className="text-muted-foreground"> *</span> : null}
      </label>
      <input
        id={id}
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        aria-required={required || undefined}
        enterKeyHint="next"
        className="h-12 w-full min-w-0 rounded-xl border border-input bg-background px-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20"
        {...input}
      />
      {error ? (
        <p id={errorId} className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function SignOutSheet({
  open,
  isAccount,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  isAccount: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);

  async function confirm() {
    if (busy) return;
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={(next) => (busy ? undefined : onOpenChange(next))}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="rounded-t-3xl pb-[max(1.25rem,env(safe-area-inset-bottom))]"
        style={{ left: "50%", right: "auto", width: "min(100%, 28rem)", translate: "-50% 0" }}
      >
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-border" />
        <SheetHeader className="px-5 pt-4">
          <SheetTitle className="text-2xl font-medium tracking-tight">Odjaviti se?</SheetTitle>
          <SheetDescription className="text-base">
            {isAccount
              ? "Novčanik i ulaznice ostaju na tvom Google računu. Prijavi se istim računom da im ponovno pristupiš."
              : "Demo saldo i profil ostaju spremljeni na ovom telefonu."}
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-3 px-5 pt-2">
          <button
            type="button"
            onClick={() => void confirm()}
            disabled={busy}
            className={cn(
              "flex h-14 touch-manipulation items-center justify-center gap-2 rounded-2xl bg-destructive text-base font-medium text-background disabled:opacity-60",
              focusRing,
            )}
          >
            <LogOut size={20} aria-hidden />
            {busy ? "Odjavljujem…" : "Odjavi se"}
          </button>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={busy}
            className={cn(
              "flex h-14 touch-manipulation items-center justify-center rounded-2xl bg-muted text-base font-medium disabled:opacity-60",
              focusRing,
            )}
          >
            Odustani
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
