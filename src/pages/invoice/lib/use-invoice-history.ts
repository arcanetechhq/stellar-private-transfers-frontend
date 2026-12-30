import { useCallback, useEffect, useRef, useState } from "react";
import {
  clearHistorySession,
  type HistoryInvoice,
  InvoiceRequestError,
  openHistory,
  openHistorySession,
  postInvoiceHistory,
  resumeHistorySession,
} from "@/entities/invoice";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";

const REFRESH_MS = 3500;
const HTTP_REFUSED = 422;

type History = {
  owner: string;
  isUnlocked: boolean;
  invoices: HistoryInvoice[] | undefined;
  hasFailed: boolean;
  isRefused: boolean;
};

async function readHistory(accountAddress: string): Promise<History> {
  const locked = {
    owner: accountAddress,
    isUnlocked: false,
    invoices: undefined,
    hasFailed: false,
    isRefused: false,
  };
  const session = await resumeHistorySession(accountAddress);
  if (!session) {
    return locked;
  }
  try {
    const rows = await postInvoiceHistory({
      apiBaseUrl: getRequiredApiBaseUrl(),
      proof: session.proof,
    });
    const invoices = await openHistory(rows, {
      accountAddress,
      historyKey: session.historyKey,
    });
    return { ...locked, isUnlocked: true, invoices };
  } catch (error) {
    if (
      error instanceof InvoiceRequestError &&
      error.status === HTTP_REFUSED
    ) {
      await clearHistorySession();
      return { ...locked, isRefused: true };
    }
    throw error;
  }
}

export function useInvoiceHistory(accountAddress: string | undefined) {
  const [history, setHistory] = useState<History>();
  const loading = useRef<string | undefined>(undefined);

  const refresh = useCallback(async () => {
    if (!accountAddress || loading.current === accountAddress) {
      return undefined;
    }
    loading.current = accountAddress;
    try {
      const next = await readHistory(accountAddress);
      setHistory(next);
      return next;
    } catch {
      setHistory((shown) => ({
        owner: accountAddress,
        isUnlocked: true,
        invoices:
          shown?.owner === accountAddress ? shown.invoices : undefined,
        hasFailed: true,
        isRefused: false,
      }));
      return undefined;
    } finally {
      loading.current = undefined;
    }
  }, [accountAddress]);

  useEffect(() => {
    void refresh();
    const sync = () => {
      if (!document.hidden) {
        void refresh();
      }
    };
    const timer = setInterval(sync, REFRESH_MS);
    document.addEventListener("visibilitychange", sync);
    globalThis.addEventListener("focus", sync);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
      globalThis.removeEventListener("focus", sync);
    };
  }, [refresh]);

  // NOTE: The server refuses a signature only when its time is wrong, which is the clock of this device.
  const unlock = useCallback(async () => {
    if (!accountAddress) {
      return false;
    }
    await openHistorySession(accountAddress);
    loading.current = undefined;
    const next = await refresh();
    return next?.isRefused ?? false;
  }, [accountAddress, refresh]);

  const shown = history?.owner === accountAddress ? history : undefined;
  return { history: shown, refresh, unlock };
}
