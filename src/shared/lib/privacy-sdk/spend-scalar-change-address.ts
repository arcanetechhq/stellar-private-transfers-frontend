import { decodePrivateAddress } from "@arcanetech/privacy-sdk-stellar/transact";
import {
  encodeStealthAddress,
  type PrivacyPoolSDK,
} from "@arcanetech/stellar-privacy-pool-zk-sdk";
import type { PrivacyPoolService } from "@arcanetech/privacy-sdk-stellar/transact";
import { getConfiguredPrivacyPoolService } from "./transact-context.js";

type SpendChangeRequest = {
  privKeyScalarHex: string;
  changePrivateAddressStpl1: string | undefined;
};

export function changeAddressForSpendScalar(
  sdk: Pick<PrivacyPoolSDK, "ecdhEphemeralPublicKeyFromScalarHex">,
  spendScalarHex: string,
): string {
  const point = sdk.ecdhEphemeralPublicKeyFromScalarHex(spendScalarHex);
  return encodeStealthAddress({ x: point.x, y: point.y });
}

export async function spendScalarPublicPoint(spendScalarHex: string): Promise<{
  address: string;
  x: string;
  y: string;
}> {
  const sdk = await getConfiguredPrivacyPoolService().getInitializedSdk();
  const point = sdk.ecdhEphemeralPublicKeyFromScalarHex(spendScalarHex);
  return {
    address: encodeStealthAddress({ x: point.x, y: point.y }),
    x: point.x.toLowerCase().replace(/^0x/u, "").padStart(64, "0"),
    y: point.y.toLowerCase().replace(/^0x/u, "").padStart(64, "0"),
  };
}

export async function spendScalarOwnsAddress(
  privateAddress: string,
  spendScalarHex: string,
): Promise<boolean> {
  const address = decodePrivateAddress(privateAddress.trim());
  const sdk = await getConfiguredPrivacyPoolService().getInitializedSdk();
  const point = sdk.ecdhEphemeralPublicKeyFromScalarHex(spendScalarHex);
  return (
    address.x.toLowerCase() === point.x.toLowerCase() &&
    address.y.toLowerCase() === point.y.toLowerCase()
  );
}

export function withSpendScalarChangeRecipient<T extends SpendChangeRequest>(
  sdk: Pick<PrivacyPoolSDK, "ecdhEphemeralPublicKeyFromScalarHex">,
  parameters: T,
): T {
  const requested = parameters.changePrivateAddressStpl1?.trim() ?? "";
  if (requested.length === 0) {
    return parameters;
  }
  return {
    ...parameters,
    changePrivateAddressStpl1: changeAddressForSpendScalar(
      sdk,
      parameters.privKeyScalarHex,
    ),
  };
}

async function sdkForWithdrawProof(
  poolService: PrivacyPoolService,
): Promise<PrivacyPoolSDK> {
  return poolService.getInitializedSdk(
    poolService.feeBearingZkConfigNonce({ kind: "withdraw" }),
  );
}

function bindWithdrawProof<T extends SpendChangeRequest, R>(
  poolService: PrivacyPoolService,
  prove: (parameters: T) => Promise<R>,
): (parameters: T) => Promise<R> {
  return async (parameters) => {
    const sdk = await sdkForWithdrawProof(poolService);
    return prove(withSpendScalarChangeRecipient(sdk, parameters));
  };
}

export function bindChangeRecipientToSpendScalar(
  poolService: PrivacyPoolService,
): PrivacyPoolService {
  poolService.prepareWithdrawTransactProof = bindWithdrawProof(
    poolService,
    poolService.prepareWithdrawTransactProof.bind(poolService),
  );
  poolService.prepareWithdrawTransactProofDual = bindWithdrawProof(
    poolService,
    poolService.prepareWithdrawTransactProofDual.bind(poolService),
  );
  return poolService;
}
