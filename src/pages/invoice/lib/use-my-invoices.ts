import { useCallback, useEffect, useState } from "react";
import {
  getInvoice,
  type KnownInvoice,
  listInvoiceIds,
  readInvoiceKey,
} from "@/entities/invoice";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";

const SHOWN_INVOICES = 20;

export type MyInvoice = {
  invoiceId: string;
  key: string;
  invoice: KnownInvoice;
};

async function readOwn(
  invoiceId: string,
  accountAddress: string,
): Promise<MyInvoice | undefined> {
  const key = readInvoiceKey(invoiceId);
  if (!key) {
    return undefined;
  }
  try {
    const read = await getInvoice({
      apiBaseUrl: getRequiredApiBaseUrl(),
      invoiceId,
      key,
    });
    return read.known && read.accountAddress === accountAddress
      ? { invoiceId, key, invoice: read }
      : undefined;
  } catch {
    return undefined;
  }
}

async function readAllOwn(accountAddress: string): Promise<MyInvoice[]> {
  const found: MyInvoice[] = [];
  for (const invoiceId of listInvoiceIds().reverse()) {
    const own = await readOwn(invoiceId, accountAddress);
    if (own) {
      found.push(own);
    }
    if (found.length === SHOWN_INVOICES) {
      break;
    }
  }
  return found;
}

export function useMyInvoices(accountAddress: string | undefined): {
  invoices: MyInvoice[];
  refresh: () => Promise<void>;
} {
  const [invoices, setInvoices] = useState<MyInvoice[]>([]);
  const refresh = useCallback(async () => {
    setInvoices(accountAddress ? await readAllOwn(accountAddress) : []);
  }, [accountAddress]);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return { invoices, refresh };
}
