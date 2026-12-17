import { useEffect, useState } from "react";
import { store, useAppSelector } from "@/store";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useWalletPrivateAddress } from "@/features/register-private-address";
import {
  readOwnedPrivatePaymentLink,
  type PrivatePaymentLinkRead,
} from "@/shared/lib/payment-link/payment-link-api";
import { thisClientOutgoingRecords } from "@/shared/lib/payment-link/outgoing-record";
import { readWalletScalarFromState } from "@/shared/lib/privacy-sdk/read-wallet-scalar-from-state.js";
import { tryGetPrivacySdkClient } from "@/shared/lib/privacy-sdk/transact-context.js";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import { nullifierOnNetwork } from "./nullifier-on-network";
import {
  paymentLinkPageAfterRead,
  type PaymentLinkPageModel,
} from "./private-payment-link-view";
import { signPaymentLinkProof } from "./sign-payment-link-proof";

async function readKnownNote(input: {
  linkId: string;
  publicKey: string;
  privateAddress: string;
}): Promise<PrivatePaymentLinkRead> {
  if (!input.publicKey || !input.privateAddress) {
    return { known: false };
  }
  try {
    return await readOwnedPrivatePaymentLink({
      linkId: input.linkId,
      accountAddress: input.publicKey,
      privateAddress: input.privateAddress,
      apiBaseUrl: getRequiredApiBaseUrl(),
      sign: (message) =>
        signPaymentLinkProof({
          message,
          accountAddress: input.publicKey,
        }),
    });
  } catch {
    return { known: false };
  }
}

async function lookupStoredNullifier(input: {
  nullifier: string;
  walletPublicKey: string;
  privateAddress: string;
}): Promise<boolean> {
  return nullifierOnNetwork({
    nullifier: input.nullifier,
    walletPublicKey: input.walletPublicKey,
    privKeyScalarHex: readWalletScalarFromState({
      getState: store.getState,
      publicKey: input.walletPublicKey,
      privateAddressStpl1: input.privateAddress,
    }),
    check: async (query) => {
      const client = tryGetPrivacySdkClient();
      if (!client) {
        return { spent: false };
      }
      return client.checkPrivateRecordSpendStatus(query);
    },
  });
}

export function useReadPaymentLink(linkId: string): {
  view: PaymentLinkPageModel;
  busy: boolean;
  readNote: () => Promise<void>;
} {
  const publicKey = useAppSelector(selectWalletPublicKey) ?? "";
  const { privateAddressStpl1 } = useWalletPrivateAddress();
  const [view, setView] = useState<PaymentLinkPageModel>({
    heading: "Unknown link",
  });
  const [busy, setBusy] = useState(false);

  async function readNote(): Promise<void> {
    setBusy(true);
    try {
      const read = await readKnownNote({
        linkId,
        publicKey,
        privateAddress: privateAddressStpl1,
      });
      const outgoingRecord = thisClientOutgoingRecords().read(linkId);
      setView(
        await paymentLinkPageAfterRead({
          read,
          ...(outgoingRecord ? { outgoingRecord } : {}),
          lookupNullifier: (nullifier) =>
            lookupStoredNullifier({
              nullifier,
              walletPublicKey: publicKey,
              privateAddress: privateAddressStpl1,
            }),
        }),
      );
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!thisClientOutgoingRecords().read(linkId)) {
      return;
    }
    void readNote();
  }, [linkId, publicKey, privateAddressStpl1]);

  return { view, busy, readNote };
}
