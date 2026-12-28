import { useEffect, useSyncExternalStore } from "react";
import { useLocation, useNavigate } from "react-router";
import { passedTextOf } from "../lib/passed-text";
import { sharedAccountPaths } from "../lib/shared-account-paths";

let received: string | undefined;
const listeners = new Set<() => void>();

function keep(text?: string): void {
  received = text;
  for (const listener of listeners) {
    listener();
  }
}

export function forgetReceivedText(): void {
  keep();
}

export function useReceivedText(): string | undefined {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => received,
  );
}

export function useSharedAccountLink(): void {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (pathname === sharedAccountPaths.open && hash) {
      keep(passedTextOf(hash));
      void navigate(sharedAccountPaths.open, { replace: true });
    }
  }, [pathname, hash, navigate]);
}
