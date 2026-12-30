import { useEffect, useState } from "react";
import { selectWalletPublicKey } from "@/entities/wallet";
import { usePrivacySdkClient } from "@/shared/lib/privacy-sdk";
import type { RecipientRegistryStatus } from "@/shared/lib/transfer/recipient-registry-status";
import { useAppSelector } from "@/store";

export function usePayeeRegistration(
  payeeAccountAddress: string,
): RecipientRegistryStatus {
  const [status, setStatus] = useState<RecipientRegistryStatus>("idle");
  const { client, ready } = usePrivacySdkClient();
  const walletPublicKey = useAppSelector(selectWalletPublicKey)?.trim() ?? "";

  useEffect(() => {
    if (!ready || !client || !walletPublicKey) {
      setStatus("idle");
      return;
    }
    let cancelled = false;
    setStatus("checking");
    void client
      .checkRegistrationStatus({
        address: payeeAccountAddress,
        walletPublicKey,
      })
      .then(
        (lookup) =>
          lookup.status === "registered" ? "registered" : "unregistered",
        () => "lookup_failed" as const,
      )
      .then((next) => {
        if (!cancelled) {
          setStatus(next);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [client, ready, walletPublicKey, payeeAccountAddress]);

  return status;
}
