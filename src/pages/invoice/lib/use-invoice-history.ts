import { useCallback, useEffect, useState } from "react";
import {
  freshHistoryProof,
  type HistoryInvoice,
  historyKeyFor,
  historyProofFor,
  openHistory,
  postInvoiceHistory,
} from "@/entities/invoice";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";

async function readHistory(accountAddress: string): Promise<HistoryInvoice[]> {
  const historyKey = await historyKeyFor(accountAddress);
  const rows = await postInvoiceHistory({
    apiBaseUrl: getRequiredApiBaseUrl(),
    proof: await historyProofFor(accountAddress),
  });
  return openHistory(rows, { accountAddress, historyKey });
}

type History = {
  owner: string;
  invoices: HistoryInvoice[];
};

export function useInvoiceHistory(accountAddress: string | undefined) {
  const [history, setHistory] = useState<History>();
  const [isLoading, setIsLoading] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  const load = useCallback(async () => {
    if (!accountAddress) {
      return;
    }
    setIsLoading(true);
    setHasFailed(false);
    try {
      const invoices = await readHistory(accountAddress);
      setHistory({ owner: accountAddress, invoices });
    } catch {
      setHasFailed(true);
    } finally {
      setIsLoading(false);
    }
  }, [accountAddress]);

  // NOTE: The wallet is asked to sign only after a click. The list reloads by itself while the last signature still works.
  useEffect(() => {
    const reload = () => {
      if (accountAddress && freshHistoryProof(accountAddress)) {
        void load();
      }
    };
    reload();
    globalThis.addEventListener("focus", reload);
    return () => {
      globalThis.removeEventListener("focus", reload);
    };
  }, [accountAddress, load]);

  return {
    invoices:
      history?.owner === accountAddress ? history?.invoices : undefined,
    isLoading,
    hasFailed,
    load,
  };
}
