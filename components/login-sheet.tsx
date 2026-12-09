"use client";

import { GoogleMark } from "@/components/icons";
import { Pattern } from "@/components/pattern";
import { useWallet } from "@/components/wallet-provider";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

export function LoginSheet() {
  const wallet = useWallet();

  return (
    <Sheet open={wallet.loginOpen} onOpenChange={(open) => (open ? wallet.openLogin() : wallet.closeLogin())}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="max-h-[92dvh] overflow-y-auto rounded-t-3xl pb-[max(1.25rem,env(safe-area-inset-bottom))]"
        style={{ left: "50%", right: "auto", width: "min(100%, 28rem)", translate: "-50% 0" }}
      >
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-border" />
        <SheetHeader className="px-5 pt-4">
          <img src="/brand/logo-stacked-orange.svg" alt="FairFest" className="mx-auto h-[64px] w-auto" />
          {/* Znak band between the logo and the headline: one 112 px tile high, edge to edge. */}
          <div className="relative -mx-5 h-28 overflow-hidden" aria-hidden>
            <Pattern name="znak" className="ff-on-sheet" />
          </div>
          <SheetTitle className="text-2xl font-medium tracking-tight">Prijavi se</SheetTitle>
          <SheetDescription className="text-base">
            Google račun otvara tvoj festival novčanik. Jedan telefon za ulaznicu i plaćanje.
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-3 px-5 pt-2">
          <button
            type="button"
            onClick={() => void wallet.loginWithGoogle()}
            disabled={wallet.connecting}
            className="flex h-14 touch-manipulation items-center justify-center gap-3 rounded-2xl border border-border bg-card text-base font-medium focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-60"
          >
            <GoogleMark />
            {wallet.connecting ? "Prijava…" : "Prijavi se Googleom"}
          </button>
          {wallet.loginError ? <p className="text-sm font-medium text-destructive">{wallet.loginError}</p> : null}
          <button
            type="button"
            onClick={wallet.continueAsDemo}
            disabled={wallet.connecting}
            className="flex h-14 touch-manipulation items-center justify-center rounded-2xl bg-primary text-base font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-60"
          >
            Nastavi kao demo korisnik
          </button>
          <p className="text-center text-sm text-muted-foreground">Demo saldo ostaje na ovom telefonu.</p>
        </div>
      </SheetContent>
    </Sheet>
  );
}

