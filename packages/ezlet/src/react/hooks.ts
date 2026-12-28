import { useEffect, useSyncExternalStore } from "react";
import { toastStore } from "../core/store";
import { holdTimers } from "../core/toast";
import type { ToastT } from "../core/types";

const EMPTY_TOASTS: readonly ToastT[] = [];

export function useToasts() {
  return useSyncExternalStore(toastStore.subscribe, toastStore.getSnapshot, () => EMPTY_TOASTS);
}

export function useHoldWhileHidden() {
  useEffect(() => {
    const sync = () => holdTimers("hidden", document.visibilityState === "hidden");
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      holdTimers("hidden", false);
    };
  }, []);
}
