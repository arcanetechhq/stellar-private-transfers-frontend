import { useCallback, useEffect, useRef, useState } from "react";
import { getInvoice, type InvoiceRead } from "@/entities/invoice";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import {
  type InvoicePoll,
  invoicePollAfter,
  nextInvoicePollMs,
} from "../model/invoice-poll";

async function askServer(invoiceId: string): Promise<InvoiceRead | undefined> {
  try {
    return await getInvoice({
      apiBaseUrl: getRequiredApiBaseUrl(),
      invoiceId,
    });
  } catch {
    return undefined;
  }
}

export function useInvoiceRead(invoiceId: string): {
  read: InvoiceRead | undefined;
  refresh: () => Promise<void>;
} {
  const [poll, setPoll] = useState<InvoicePoll | undefined>();
  const latestRequest = useRef(0);

  const refresh = useCallback(async () => {
    latestRequest.current += 1;
    const request = latestRequest.current;
    const answer = await askServer(invoiceId);
    if (request === latestRequest.current) {
      setPoll((previous) => invoicePollAfter(previous, answer));
    }
  }, [invoiceId]);

  useEffect(() => {
    setPoll(undefined);
    void refresh();
    return () => {
      latestRequest.current += 1;
    };
  }, [refresh]);

  useEffect(() => {
    const delay = poll && nextInvoicePollMs(poll);
    if (delay === undefined) {
      return;
    }
    const timer = setTimeout(() => {
      void refresh();
    }, delay);
    return () => {
      clearTimeout(timer);
    };
  }, [poll, refresh]);

  return { read: poll?.read, refresh };
}
