import { useEffect, useState } from "react";
import { getInvoice, type InvoiceRead } from "@/shared/lib/invoice/invoice-api";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";

export function useInvoiceRead(invoiceId: string): InvoiceRead | undefined {
  const [read, setRead] = useState<InvoiceRead | undefined>();
  useEffect(() => {
    let cancelled = false;
    if (!invoiceId) {
      setRead({ known: false, expired: false });
      return;
    }
    void (async () => {
      try {
        const result = await getInvoice({
          apiBaseUrl: getRequiredApiBaseUrl(),
          invoiceId,
        });
        if (!cancelled) {
          setRead(result);
        }
      } catch {
        if (!cancelled) {
          setRead({ known: false, expired: false });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [invoiceId]);
  return read;
}
