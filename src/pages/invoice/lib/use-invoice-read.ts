import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import {
  getInvoice,
  type InvoiceRead,
  readInvoiceKey,
  rememberInvoiceKey,
} from "@/entities/invoice";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import {
  type InvoicePoll,
  invoicePollAfter,
  nextInvoicePollMs,
} from "../model/invoice-poll";

async function askServer(
  invoiceId: string,
  linkKey: string,
): Promise<InvoiceRead | undefined> {
  const key = linkKey || readInvoiceKey(invoiceId);
  try {
    const read = await getInvoice({
      apiBaseUrl: getRequiredApiBaseUrl(),
      invoiceId,
      key,
    });
    if (key && read.known && read.seal) {
      rememberInvoiceKey(invoiceId, key);
    }
    return read;
  } catch {
    return undefined;
  }
}

export function useInvoiceRead(invoiceId: string): {
  read: InvoiceRead | undefined;
  refresh: () => Promise<void>;
} {
  const linkKey = useLocation().hash.slice(1);
  const [poll, setPoll] = useState<InvoicePoll | undefined>();
  const latestRequest = useRef(0);

  const refresh = useCallback(async () => {
    latestRequest.current += 1;
    const request = latestRequest.current;
    const answer = await askServer(invoiceId, linkKey);
    if (request === latestRequest.current) {
      setPoll((previous) => invoicePollAfter(previous, answer));
    }
  }, [invoiceId, linkKey]);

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
