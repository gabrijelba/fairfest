"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ThirdwebClient } from "thirdweb";
import { useActiveAccount, useActiveWallet, useAutoConnect, useConnect, useDisconnect } from "thirdweb/react";
import type { Wallet } from "thirdweb/wallets";
import { chainReady, toCents } from "@/lib/contracts";
import { txErrorMessage } from "@/lib/errors";
import { addDemoCents, clearDemoMode, DEMO_ADDRESS, readDemoSession, spendDemoCents, startDemo } from "@/lib/demo-wallet";
import { readFairKmBalance } from "@/lib/fairkm";
import { accountIsReady, setupAccount } from "@/lib/setup-account";
import { client, festivalWallet, thirdwebChain } from "@/lib/thirdweb";

const setupInflight = new Map<string, Promise<void>>();

type WalletStatus = "logged-out" | "demo" | "account";

type WalletContextValue = {
  ready: boolean;
  booted: boolean;
  /** True while a saved Google session is being restored after a reload. */
  restoring: boolean;
  status: WalletStatus;
  address: `0x${string}` | null;
  cents: number;
  settingUp: boolean;
  setupError: boolean;
  loginOpen: boolean;
  loginError: string | null;
  connecting: boolean;
  openLogin: () => void;
  closeLogin: () => void;
  loginWithGoogle: () => Promise<void>;
  continueAsDemo: () => void;
  topUp: (km: number) => Promise<{ hash: `0x${string}` | null }>;
  deductDemo: (cents: number) => void;
  refreshBalance: () => Promise<void>;
  signOut: () => Promise<void>;
};

const WalletContext = createContext<WalletContextValue | null>(null);

export function useWallet() {
  const value = useContext(WalletContext);
  if (!value) throw new Error("useWallet must be used within WalletProvider");
  return value;
}

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const account = useActiveAccount();
  const activeWallet = useActiveWallet();
  const { connect, isConnecting } = useConnect();
  const { disconnect } = useDisconnect();
  const ready = chainReady();
  const preferDemo = useRef(false);
  const wallets = useMemo(() => [festivalWallet()], []);

  const [booted, setBooted] = useState(false);
  const [restoring, setRestoring] = useState(client != null);
  const [status, setStatus] = useState<WalletStatus>("logged-out");
  const [address, setAddress] = useState<`0x${string}` | null>(null);
  const [cents, setCents] = useState(0);
  const [settingUp, setSettingUp] = useState(false);
  const [setupError, setSetupError] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  useEffect(() => {
    const session = readDemoSession();
    if (session) {
      setStatus("demo");
      setAddress(session.address);
      setCents(session.cents);
    }
    setBooted(true);
  }, []);

  useEffect(() => {
    if (!account?.address || preferDemo.current) return;
    clearDemoMode();
    setStatus("account");
    setAddress(account.address as `0x${string}`);
  }, [account?.address]);

  useEffect(() => {
    if (!account || status !== "account") return;
    const current = account.address;
    if (accountIsReady(current)) return;
    let active = true;
    let run = setupInflight.get(current);
    if (!run) {
      setSettingUp(true);
      setSetupError(false);
      run = setupAccount(account).finally(() => {
        setupInflight.delete(current);
      });
      setupInflight.set(current, run);
    }
    run
      .then(() => {
        if (active) setSetupError(false);
      })
      .catch(() => {
        if (active) setSetupError(true);
      })
      .finally(() => {
        if (active) setSettingUp(false);
      });
    return () => {
      active = false;
    };
  }, [account, status]);

  useEffect(() => {
    if (status === "logged-out") return;
    let cancelled = false;

    async function tick() {
      if (status === "demo") {
        const session = readDemoSession();
        if (!cancelled && session) setCents(session.cents);
        return;
      }
      if (status === "account" && address) {
        try {
          const next = await readFairKmBalance(address);
          if (!cancelled) setCents(next);
        } catch {
          // Keep the last balance if the RPC blips.
        }
      }
    }

    tick();
    const id = setInterval(tick, 5000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [status, address, settingUp]);

  async function loginWithGoogle() {
    if (!client || !ready) {
      setLoginError("Google prijava nije postavljena.");
      return;
    }
    const thirdwebClient = client;
    preferDemo.current = false;
    setLoginError(null);
    try {
      await connect(async () => {
        const wallet = festivalWallet();
        await wallet.connect({
          client: thirdwebClient,
          chain: thirdwebChain,
          strategy: "google",
        });
        return wallet;
      });
      setLoginOpen(false);
    } catch {
      setLoginError("Prijava nije uspjela.");
    }
  }

  function continueAsDemo() {
    preferDemo.current = true;
    if (activeWallet) disconnect(activeWallet);
    const next = startDemo();
    setStatus("demo");
    setAddress(DEMO_ADDRESS);
    setCents(next);
    setSetupError(false);
    setLoginError(null);
    setLoginOpen(false);
  }

  async function signOut() {
    preferDemo.current = false;
    clearDemoMode();
    if (activeWallet) {
      try {
        await disconnect(activeWallet);
      } catch {
        // The wallet is gone locally either way; still clear our session below.
      }
    }
    setStatus("logged-out");
    setAddress(null);
    setCents(0);
    setSettingUp(false);
    setSetupError(false);
    setLoginError(null);
    setLoginOpen(false);
  }

  function deductDemo(cents: number) {
    setCents(spendDemoCents(cents));
  }

  async function refreshBalance() {
    if (status === "demo") {
      const session = readDemoSession();
      if (session) setCents(session.cents);
      return;
    }
    if (status === "account" && address) {
      try {
        setCents(await readFairKmBalance(address));
      } catch {
        // Keep the last balance if the RPC blips.
      }
    }
  }

  async function topUp(km: number) {
    if (status === "demo") {
      const next = addDemoCents(toCents(km));
      setCents(next);
      return { hash: null };
    }
    if (!address) throw new Error("Nisi prijavljen.");
    const response = await fetch("/api/topup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address, amountKM: km }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(typeof data.error === "string" ? data.error : txErrorMessage());
    }
    try {
      setCents(await readFairKmBalance(address));
    } catch {
      setCents((current) => current + toCents(km));
    }
    const hash = typeof data.hash === "string" ? (data.hash as `0x${string}`) : null;
    return { hash };
  }

  return (
    <WalletContext.Provider
      value={{
        ready,
        booted,
        restoring,
        status,
        address,
        cents,
        settingUp,
        setupError,
        loginOpen,
        loginError,
        connecting: isConnecting,
        openLogin: () => {
          setLoginError(null);
          setLoginOpen(true);
        },
        closeLogin: () => setLoginOpen(false),
        loginWithGoogle,
        continueAsDemo,
        topUp,
        deductDemo,
        refreshBalance,
        signOut,
      }}
    >
      {client ? <SessionRestore client={client} wallets={wallets} onSettled={() => setRestoring(false)} /> : null}
      {children}
    </WalletContext.Provider>
  );
}

/**
 * Same as thirdweb's <AutoConnect>, but reports when the restore attempt is over.
 * A query paused by react-query (device offline) also counts as over, so screens
 * can show their offline state instead of waiting forever.
 */
function SessionRestore({
  client,
  wallets,
  onSettled,
}: {
  client: ThirdwebClient;
  wallets: Wallet[];
  onSettled: () => void;
}) {
  const query = useAutoConnect({ client, wallets });
  const settled = !query.isPending || query.fetchStatus === "paused";
  useEffect(() => {
    if (settled) onSettled();
  }, [settled, onSettled]);
  return null;
}
