import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getPrivacySdkClientOrThrow } from "@/shared/lib/privacy-sdk/transact-context.js";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useAppSelector } from "@/store";
import { CopyValue, Spinner } from "./primitives";

export type RegistryKeys = ReadonlyMap<string, string | undefined>;

async function readRegistryKey(
  address: string,
  walletPublicKey: string,
): Promise<string | undefined> {
  const lookup = await getPrivacySdkClientOrThrow().checkRegistrationStatus({
    address,
    walletPublicKey,
  });
  return lookup.status === "registered"
    ? (lookup.privateAddressStpl1 ?? undefined)
    : undefined;
}

export function useRegistryKeys(addresses: readonly string[]) {
  const wallet = useAppSelector(selectWalletPublicKey) ?? "";
  const [keys, setKeys] = useState<RegistryKeys>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const list = addresses.join(" ");
  useEffect(() => {
    let isCurrent = true;
    const load = async () => {
      setFailed(false);
      setKeys(undefined);
      try {
        const found = await Promise.all(
          list
            .split(" ")
            .map(
              async (address) =>
                [address, await readRegistryKey(address, wallet)] as const,
            ),
        );
        if (isCurrent) {
          setKeys(new Map(found));
        }
      } catch {
        if (isCurrent) {
          setFailed(true);
        }
      }
    };
    void load();
    return () => {
      isCurrent = false;
    };
  }, [list, wallet, attempt]);
  return {
    keys,
    failed,
    retry: () => {
      setAttempt((count) => count + 1);
    },
    missing: keys
      ? [...keys].flatMap(([address, key]) => (key ? [] : address))
      : [],
  };
}

export function RegistryKey(properties: {
  keys: RegistryKeys | undefined;
  address: string;
  failed?: boolean;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  const { keys, address } = properties;
  if (properties.failed) {
    return undefined;
  }
  const key = keys?.get(address);
  if (key) {
    return (
      <div className="groups-registry-key">
        <span className="tre-muted">{translate("registryKey")}</span>
        <CopyValue value={key} />
      </div>
    );
  }
  return (
    <span className="tre-row tre-muted">
      {keys ? translate("notRegistered") : <Spinner />}
    </span>
  );
}
