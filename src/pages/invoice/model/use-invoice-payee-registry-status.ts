import { useEffect, useState } from "react";
import { usePrivacySdkClient } from "@/app/providers/privacy-sdk-provider";
import { useAppSelector } from "@/store";
import { selectWalletPublicKey } from "@/entities/wallet";
import type { RecipientRegistryStatus } from "@/pages/create-transfer/model/recipient-registry-status";
import { fetchPayeeAccountForInvoice } from "../lib/fetch-payee-account";

export function useInvoicePayeeRegistryStatus(input: {
  invoiceId: string;
}): RecipientRegistryStatus {
  const [status, setStatus] = useState<RecipientRegistryStatus>("idle");
  const { client, ready } = usePrivacySdkClient();
  const walletPublicKey = useAppSelector(selectWalletPublicKey)?.trim() ?? "";

  useEffect(() => {
    if (!ready || !client || !walletPublicKey || !input.invoiceId) {
      setStatus("idle");
      return;
    }
    setStatus("checking");
    let cancelled = false;
    void (async () => {
      try {
        const payeeAccountAddress = await fetchPayeeAccountForInvoice({
          invoiceId: input.invoiceId,
          payerAccountAddress: walletPublicKey,
          now: () => new Date(),
        });
        if (cancelled) {
          return;
        }
        const lookup = await client.checkRegistrationStatus({
          address: payeeAccountAddress,
          walletPublicKey,
        });
        if (cancelled) {
          return;
        }
        setStatus(
          lookup.status === "registered" ? "registered" : "unregistered",
        );
      } catch {
        if (!cancelled) {
          setStatus("lookup_failed");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [client, ready, walletPublicKey, input.invoiceId]);

  return status;
}
