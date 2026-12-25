import { useEffect, useState } from "react";
import { getInvoice } from "@/shared/lib/invoice/invoice-api";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";

export function useInvoiceExpiry(
  invoiceId: string | undefined,
): string | undefined {
  const [expiresAt, setExpiresAt] = useState<string | undefined>();
  useEffect(() => {
    let cancelled = false;
    if (!invoiceId) {
      setExpiresAt(undefined);
      return;
    }
    void (async () => {
      try {
        const read = await getInvoice({
          apiBaseUrl: getRequiredApiBaseUrl(),
          invoiceId,
        });
        if (!cancelled) {
          setExpiresAt(read.known ? read.expiresAt : undefined);
        }
      } catch {
        if (!cancelled) {
          setExpiresAt(undefined);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [invoiceId]);
  return expiresAt;
}
