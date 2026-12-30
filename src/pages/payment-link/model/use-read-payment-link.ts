import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import { useGetAssetsQuery } from "@/entities/asset";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useWalletPrivateAddress } from "@/features/register-private-address";
import {
  readOwnedPrivatePaymentLink,
  type PrivatePaymentLinkRead,
} from "@/shared/lib/payment-link/payment-link-api";
import { thisClientOutgoingRecords } from "@/shared/lib/payment-link/outgoing-record";
import {
  paymentLinkPageAfterRead,
  type PaymentLinkPageModel,
} from "@/shared/lib/payment-link/private-payment-link-view";
import { tryGetPrivacySdkClient } from "@/shared/lib/privacy-sdk/transact-context.js";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import { nullifierOnNetwork } from "./nullifier-on-network";
import { receiveReadEscrowNote } from "./receive-read-escrow-note";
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
  commitment: string;
  walletPublicKey: string;
  spendScalarHex: string;
}): Promise<boolean> {
  return nullifierOnNetwork({
    nullifier: input.nullifier,
    commitment: input.commitment,
    walletPublicKey: input.walletPublicKey,
    privKeyScalarHex: input.spendScalarHex,
    check: async (query) => {
      const client = tryGetPrivacySdkClient();
      if (!client) {
        return { spent: false };
      }
      return client.checkPrivateRecordSpendStatus(query);
    },
  });
}

async function loadPaymentLinkPage(input: {
  linkId: string;
  publicKey: string;
  privateAddress: string;
  spendScalarHex: string;
}): Promise<PaymentLinkPageModel> {
  const read = await readKnownNote(input);
  const outgoingRecord = thisClientOutgoingRecords().read(input.linkId);
  return paymentLinkPageAfterRead({
    read,
    ...(outgoingRecord ? { outgoingRecord } : {}),
    lookupNullifier: (nullifier) =>
      lookupStoredNullifier({
        nullifier,
        commitment: outgoingRecord?.commitment ?? "",
        walletPublicKey: input.publicKey,
        spendScalarHex: input.spendScalarHex,
      }),
  });
}

export function useReadPaymentLink(linkId: string): {
  view: PaymentLinkPageModel;
  busy: boolean;
  receiveError?: string;
  readNote: () => Promise<void>;
  receiveNote: () => Promise<void>;
} {
  const dispatch = useAppDispatch();
  const { data: catalog } = useGetAssetsQuery();
  const publicKey = useAppSelector(selectWalletPublicKey) ?? "";
  const { privateAddressStpl1, ensureWalletScalar } = useWalletPrivateAddress();
  const [view, setView] = useState<PaymentLinkPageModel>({
    heading: "Unknown link",
  });
  const [busy, setBusy] = useState(false);
  const [receiveError, setReceiveError] = useState<string | undefined>();

  async function readNote(): Promise<void> {
    setBusy(true);
    try {
      const spendScalarHex = await ensureWalletScalar();
      setView(
        await loadPaymentLinkPage({
          linkId,
          publicKey,
          privateAddress: privateAddressStpl1,
          spendScalarHex,
        }),
      );
    } catch {
      setView({ heading: "Unknown link" });
    } finally {
      setBusy(false);
    }
  }

  async function receiveNote(): Promise<void> {
    if (view.heading !== "escrow note") {
      return;
    }
    if (
      !view.nonce ||
      !view.transactionId ||
      !publicKey ||
      !privateAddressStpl1
    ) {
      return;
    }
    setBusy(true);
    setReceiveError(undefined);
    try {
      await ensureWalletScalar();
      await receiveReadEscrowNote({
        dispatch,
        catalog: catalog ?? [],
        walletPublicKey: publicKey,
        privateAddress: privateAddressStpl1,
        nonce: view.nonce,
        transactionId: view.transactionId,
      });
    } catch (error: unknown) {
      setReceiveError(
        error instanceof Error
          ? error.message
          : "The escrow note was not received.",
      );
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!publicKey || !privateAddressStpl1) {
      setView({ heading: "Unknown link" });
      return;
    }
    void readNote();
  }, [linkId, publicKey, privateAddressStpl1]);

  return { view, busy, receiveError, readNote, receiveNote };
}
