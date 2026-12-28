import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useGetAssetsQuery } from "@/entities/asset";
import { useWalletPrivateAddress } from "@/entities/private-address";
import { selectWalletPublicKey } from "@/entities/wallet";
import {
  getPrivacyPoolServiceConfiguredSnapshot,
  subscribePrivacyPoolServiceConfigured,
} from "@/shared/lib/privacy-sdk/transact-context.js";
import { useAppSelector } from "@/store";
import type { SharedAccountsMember } from "../lib/connect-shared-accounts";
import { areSharedAccountsAvailable } from "../lib/shared-accounts-config";
import {
  lockSharedAccounts,
  openSharedAccounts,
  refreshSharedAccounts,
} from "./shared-accounts-store";

const POLL_INTERVAL_MS = 15_000;

function useMember(): SharedAccountsMember | undefined {
  const wallet = useAppSelector(selectWalletPublicKey);
  const { registryStatus, scalarHex } = useWalletPrivateAddress();
  const { data: assets } = useGetAssetsQuery();
  const isClientReady = useSyncExternalStore(
    subscribePrivacyPoolServiceConfigured,
    getPrivacyPoolServiceConfiguredSnapshot,
  );
  return useMemo(() => {
    const isReady =
      wallet && scalarHex && registryStatus === "active" && isClientReady;
    if (!isReady || !assets) {
      return;
    }
    return {
      wallet,
      secretHex: scalarHex,
      assets: assets.flatMap(({ clientContract }) => clientContract ?? []),
    };
  }, [wallet, scalarHex, registryStatus, isClientReady, assets]);
}

export function useSharedAccountsConnection(): void {
  const wallet = useAppSelector(selectWalletPublicKey);
  const member = useMember();

  useEffect(() => {
    lockSharedAccounts();
  }, [wallet]);

  useEffect(() => {
    if (!member || !areSharedAccountsAvailable()) {
      return;
    }
    void openSharedAccounts(member);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshSharedAccounts();
      }
    }, POLL_INTERVAL_MS);
    return () => {
      clearInterval(timer);
    };
  }, [member]);
}
