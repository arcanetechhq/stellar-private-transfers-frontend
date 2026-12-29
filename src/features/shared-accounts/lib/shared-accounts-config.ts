import { readClientEnvironment } from "@/shared/lib/privacy-sdk/read-client-environment";
import { readRelayRuntimeConfig } from "@/shared/lib/protocol-relay/relay-api";
import { readPrivateDataOriginFromEnvironment } from "@/shared/stellar/read-private-data-origin";

export type SharedAccountsOrigins = {
  exchangeOrigin: string;
  relayOrigin: string;
  privateDataOrigin: string | undefined;
  feeCollector: string | undefined;
};

export function readSharedAccountsOrigins(): SharedAccountsOrigins | undefined {
  const exchangeOrigin = readClientEnvironment(
    "VITE_SHARED_ACCOUNT_EXCHANGE_ORIGIN",
  );
  const relayOrigin = readRelayRuntimeConfig()?.origin;
  if (!exchangeOrigin || !relayOrigin) {
    return undefined;
  }
  return {
    exchangeOrigin,
    relayOrigin,
    privateDataOrigin: readPrivateDataOriginFromEnvironment(),
    feeCollector: readClientEnvironment("VITE_FEE_COLLECTOR_ADDRESS"),
  };
}

export function areSharedAccountsAvailable(): boolean {
  return readSharedAccountsOrigins() !== undefined;
}
