import React, { useEffect } from "react";
import { selectWalletPublicKey } from "@/entities/wallet";
import { getPrivacyPoolServiceConfiguredSnapshot } from "@/shared/lib/privacy-sdk/transact-context.js";
import { useAppSelector } from "@/store";
import { neededLinkPorts } from "../lib/needed-link-ports";
import { neededLinkSweep } from "../model/create-needed-links";

const SWEEP_INTERVAL_MS = 5000;

function useCreateNeededPaymentLinks(): void {
  const walletPublicKey = useAppSelector(selectWalletPublicKey)?.trim();

  useEffect(() => {
    if (!walletPublicKey) {
      return;
    }
    const sweep = neededLinkSweep(neededLinkPorts());
    const run = () => {
      if (getPrivacyPoolServiceConfiguredSnapshot()) {
        void sweep(walletPublicKey);
      }
    };
    run();
    const interval = setInterval(run, SWEEP_INTERVAL_MS);
    return () => {
      clearInterval(interval);
    };
  }, [walletPublicKey]);
}

export function CreateNeededPaymentLinks(): React.JSX.Element {
  useCreateNeededPaymentLinks();
  return <></>;
}
