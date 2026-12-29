import {
  createStellarSharedAccounts,
  type SharedAccountsService,
} from "@arcanetech/privacy-sdk-stellar";
import { createPrivateDataProvider } from "@arcanetech/privacy-sdk-data-layer";
import { createSharedAccountRelay } from "@arcanetech/privacy-sdk-relay";
import {
  STELLAR_OUTPUT_NOTE_DATA_TYPE,
  stellarOutputNoteRecordSchema,
} from "@/shared/lib/private-data/stellar-private-data";
import {
  getPrivacySdkClientOrThrow,
  getPrivacyTransactEnvironment,
} from "@/shared/lib/privacy-sdk/transact-context.js";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import type { AssetDto } from "@/entities/asset";
import { sharedAccountsStorage } from "./browser-storage";
import { memberWallet } from "./member-wallet";
import { quoteSharedAccountFee } from "./quote-shared-account-fee";
import { readSharedAccountsOrigins } from "./shared-accounts-config";

export type SharedAccountsMember = {
  wallet: string;
  secretHex: string;
  assets: readonly AssetDto[];
};

type ConnectionEvents = { onSigned: () => void };

function noteFinder(origin: string) {
  const provider = createPrivateDataProvider({
    origin,
    dataType: STELLAR_OUTPUT_NOTE_DATA_TYPE,
    recordSchema: stellarOutputNoteRecordSchema,
  });
  return ({
    privateAddress,
    asset,
  }: {
    privateAddress: string;
    asset: string;
  }) => provider.find({ privateAddress, asset });
}

export async function connectSharedAccounts(
  member: SharedAccountsMember,
  { onSigned }: ConnectionEvents,
): Promise<SharedAccountsService> {
  const origins = readSharedAccountsOrigins();
  if (!origins) {
    throw new Error("Shared accounts are not configured.");
  }
  getPrivacySdkClientOrThrow();
  const apiBaseUrl = getRequiredApiBaseUrl();
  return createStellarSharedAccounts({
    environment: getPrivacyTransactEnvironment(),
    member: { address: member.wallet, secretHex: member.secretHex },
    exchangeOrigin: origins.exchangeOrigin,
    relay: createSharedAccountRelay({ origin: origins.relayOrigin }),
    storage: sharedAccountsStorage,
    ...memberWallet(member.wallet, { assets: member.assets, onSigned }),
    assets: member.assets.flatMap(({ clientContract }) => clientContract ?? []),
    quoteFee: (request) =>
      quoteSharedAccountFee(request, {
        apiBaseUrl,
        collector: origins.feeCollector,
      }),
    ...(origins.privateDataOrigin
      ? { findNotes: noteFinder(origins.privateDataOrigin) }
      : {}),
  });
}
