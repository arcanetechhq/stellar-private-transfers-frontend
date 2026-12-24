import { DEFAULT_PRIVATE_ADDRESS_SIGN_NONCE } from "@/shared/lib/privacy-sdk/index.js";
import { readLegacyRecipientScalarHex } from "@/shared/lib/private-address/read-legacy-recipient-scalar-hex.js";
import { loadPrivacySdkState } from "@/shared/lib/privacy-sdk/persist-privacy-sdk-state.js";
import { readWalletPrivateAddressViewFromSdkState } from "@/shared/lib/privacy-sdk/wallet-private-address-sdk-branch.js";
import {
  readWalletScalarHexFromSdkBranch,
  readWalletScalarHexFromSdkState,
} from "@/shared/lib/privacy-sdk/wallet-scalar-sdk-state.js";

type ScalarStateRoot = { privacySdkState?: unknown };

export function readPersistedWalletScalarHex(input: {
  publicKey: string;
  nonce: string;
}): string | undefined {
  const branch = loadPrivacySdkState(input.publicKey.trim());
  if (!branch) {
    return undefined;
  }
  return readWalletScalarHexFromSdkBranch({
    branch,
    owner: input.publicKey,
    nonce: input.nonce,
  });
}

function firstScalarHex(
  candidates: Array<string | undefined>,
): string | undefined {
  for (const candidate of candidates) {
    const trimmed = candidate?.trim();
    if (trimmed) {
      return trimmed;
    }
  }
  return undefined;
}

function scalarHexForPrivateAddress(input: {
  state: ScalarStateRoot;
  publicKey: string;
  privateAddressStpl1: string;
}): string | undefined {
  const view = readWalletPrivateAddressViewFromSdkState({
    state: input.state,
    owner: input.publicKey,
  });
  const match = Object.entries(view.byNonce).find(
    ([, entry]) =>
      entry.privateAddress.trim() === input.privateAddressStpl1.trim(),
  );
  if (!match) {
    return undefined;
  }
  return view.scalarByNonce[match[0]];
}

export function readWalletScalarFromState(input: {
  getState: () => ScalarStateRoot;
  publicKey: string;
  privateAddressStpl1: string;
  defaultNonce?: string;
}): string | undefined {
  const trimmedPublicKey = input.publicKey.trim();
  const nonce = (
    input.defaultNonce ?? DEFAULT_PRIVATE_ADDRESS_SIGN_NONCE
  ).trim();
  const state = input.getState();
  const view = readWalletPrivateAddressViewFromSdkState({
    state,
    owner: trimmedPublicKey,
  });
  return firstScalarHex([
    readWalletScalarHexFromSdkState({
      state,
      owner: trimmedPublicKey,
      nonce,
    }),
    scalarHexForPrivateAddress({
      state,
      publicKey: trimmedPublicKey,
      privateAddressStpl1: input.privateAddressStpl1,
    }),
    view.scalarByNonce[nonce],
    readPersistedWalletScalarHex({
      publicKey: trimmedPublicKey,
      nonce,
    }),
    readLegacyRecipientScalarHex(trimmedPublicKey, nonce),
  ]);
}
