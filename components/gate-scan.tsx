"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import type { IDetectedBarcode } from "@yudiel/react-qr-scanner";
import { Check, XIcon } from "@/components/icons";
import { basescanTxUrl } from "@/lib/contracts";
import { txErrorMessage } from "@/lib/errors";
import { parseTicketQr } from "@/lib/tickets";
import { cn } from "@/lib/utils";

const QrScanner = dynamic(() => import("@yudiel/react-qr-scanner").then((mod) => mod.Scanner), { ssr: false });

type Phase = "live" | "checking" | "done";
type Result = { kind: "ok"; hash: string | null } | { kind: "bad"; reason: string };

export function GateScan() {
  const [phase, setPhase] = useState<Phase>("live");
  const [result, setResult] = useState<Result | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const busy = useRef(false);
  const alive = useRef(true);
  const armTimer = useRef<number | null>(null);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (armTimer.current !== null) window.clearTimeout(armTimer.current);
    };
  }, []);

  function onScan(codes: IDetectedBarcode[]) {
    if (busy.current || phase !== "live") return;
    const raw = codes[0]?.rawValue;
    if (!raw) return;
    busy.current = true;
    const parsed = parseTicketQr(raw);
    if (!parsed) {
      setResult({ kind: "bad", reason: "Ovo nije ulaznica." });
      setPhase("done");
      return;
    }
    setPhase("checking");
    void submit(parsed);
  }

  async function submit(parsed: { tokenId: number; ts: number }) {
    try {
      const response = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const body = (await response.json().catch(() => null)) as { error?: unknown; hash?: unknown } | null;
      if (!alive.current) return;
      if (!response.ok) {
        setResult({
          kind: "bad",
          reason: typeof body?.error === "string" ? body.error : txErrorMessage(),
        });
        setPhase("done");
        return;
      }
      const hash = typeof body?.hash === "string" && /^0x[0-9a-fA-F]{64}$/.test(body.hash) ? body.hash : null;
      setResult({ kind: "ok", hash });
      setPhase("done");
    } catch {
      if (!alive.current) return;
      setResult({ kind: "bad", reason: txErrorMessage() });
      setPhase("done");
    }
  }

  function again() {
    setResult(null);
    setPhase("live");
    if (armTimer.current !== null) window.clearTimeout(armTimer.current);
    armTimer.current = window.setTimeout(() => {
      busy.current = false;
      armTimer.current = null;
    }, 900);
  }

  const ok = result?.kind === "ok";

  return (
    <div className="flex min-h-[calc(100dvh-env(safe-area-inset-top))] w-full flex-1 flex-col">
      <header className="px-4 pt-4 pb-3">
        <p className="text-sm font-bold tracking-wide text-primary">FairFest</p>
        <h1 className="text-3xl font-semibold tracking-tight">Ulaz</h1>
      </header>
      <div className="flex min-h-72 flex-1 items-center justify-center overflow-hidden bg-foreground">
        <QrScanner
          onScan={onScan}
          onError={() => setCameraError("Kamera nije dostupna.")}
          paused={phase !== "live"}
          constraints={{ facingMode: "environment" }}
          formats={["qr_code"]}
          allowMultiple
          scanDelay={800}
          sound={false}
          components={{ finder: true, torch: false, zoom: false, onOff: false }}
          classNames={{ container: "w-full", video: "h-full w-full object-cover" }}
        />
      </div>
      <div className="px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <p className={cn("text-center text-base", cameraError ? "font-medium text-destructive" : "text-muted-foreground")}>
          {cameraError ?? "Usmjeri kameru na QR ulaznice."}
        </p>
      </div>

      {phase !== "live" ? (
        <div
          role="status"
          aria-live="assertive"
          className={cn(
            "fixed inset-y-0 left-1/2 z-50 flex w-full max-w-md -translate-x-1/2 flex-col px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]",
            phase === "checking" && "bg-background text-foreground",
            phase === "done" && ok && "bg-[#0d7a3a] text-white",
            phase === "done" && !ok && "bg-[#b42318] text-white",
          )}
        >
          <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
            {phase === "checking" ? (
              <>
                <div className="size-16 animate-spin rounded-full border-4 border-muted border-t-primary" />
                <p className="text-2xl font-semibold">Provjeravam…</p>
              </>
            ) : ok ? (
              <>
                <motion.div
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 420, damping: 22 }}
                  className="flex size-28 items-center justify-center rounded-full bg-white text-[#0d7a3a]"
                >
                  <Check className="size-16" strokeWidth={3} aria-hidden />
                </motion.div>
                <h2 className="text-balance text-4xl font-semibold tracking-tight">Dobrodošli ✓</h2>
                {result.hash ? (
                  <a
                    href={basescanTxUrl(result.hash)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-lg font-semibold underline underline-offset-4"
                  >
                    Pogledaj na Basescanu
                  </a>
                ) : null}
              </>
            ) : (
              <>
                <motion.div
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 420, damping: 22 }}
                  className="flex size-28 items-center justify-center rounded-full bg-white text-[#b42318]"
                >
                  <XIcon className="size-16" strokeWidth={3} aria-hidden />
                </motion.div>
                <h2 className="text-balance text-3xl font-semibold tracking-tight">
                  {result?.kind === "bad" ? result.reason : txErrorMessage()}
                </h2>
              </>
            )}
          </div>
          {phase === "done" ? (
            <button
              type="button"
              onClick={again}
              className={cn(
                "flex h-14 w-full touch-manipulation items-center justify-center rounded-2xl bg-white text-lg font-semibold focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-white",
                ok ? "text-[#0d7a3a]" : "text-[#b42318]",
              )}
            >
              {ok ? "Sljedeći" : "Pokušaj ponovno"}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
