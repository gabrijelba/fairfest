"use client";

import { useSyncExternalStore } from "react";
import { readOffline, serverOffline, subscribeDemo } from "@/lib/demo-panel";

function subscribeNetwork(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

/** False when the device has no network or the demo panel's "Offline način" is on. */
export function useOnline() {
  const network = useSyncExternalStore(subscribeNetwork, () => navigator.onLine, () => true);
  const demoOffline = useSyncExternalStore(subscribeDemo, readOffline, serverOffline);
  return network && !demoOffline;
}
