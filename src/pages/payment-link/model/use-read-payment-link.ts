import { useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import { useGetAssetsQuery } from "@/entities/asset";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useWalletPrivateAddress } from "@/features/register-private-address";
import { readOwnedPrivatePaymentLink } from "@/shared/lib/payment-link/payment-link-api";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import { readPaymentLinkForViewer } from "./private-payment-link-view";
import type { PrivatePaymentLinkView } from "./private-payment-link-view";
import { receiveReadEscrowNote } from "./receive-read-escrow-note";
import { signPaymentLinkProof } from "./sign-payment-link-proof";

export function useReadPaymentLink(linkId: string): {
  view: PrivatePaymentLinkView;
  busy: boolean;
  receiveError?: string;
  readNote: () => Promise<void>;
  receiveNote: () => Promise<void>;
} {
  const dispatch = useAppDispatch();
  const { data: catalog } = useGetAssetsQuery();
  const publicKey = useAppSelector(selectWalletPublicKey) ?? "";
  const { privateAddressStpl1, ensureWalletScalar } = useWalletPrivateAddress();
  const [view, setView] = useState<PrivatePaymentLinkView>({
    heading: "Unknown link",
  });
  const [busy, setBusy] = useState(false);
  const [receiveError, setReceiveError] = useState<string | undefined>();

  async function readNote(): Promise<void> {
    setBusy(true);
    try {
      setView(
        await readPaymentLinkForViewer({
          privateAddress: privateAddressStpl1,
          readOwned: () =>
            readOwnedPrivatePaymentLink({
              linkId,
              accountAddress: publicKey,
              privateAddress: privateAddressStpl1,
              apiBaseUrl: getRequiredApiBaseUrl(),
              sign: (message) =>
                signPaymentLinkProof({ message, accountAddress: publicKey }),
            }),
        }),
      );
    } catch {
      setView({ heading: "Unknown link" });
    } finally {
      setBusy(false);
    }
  }

  async function receiveNote(): Promise<void> {
    if (
      view.heading !== "escrow note" ||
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

  return { view, busy, receiveError, readNote, receiveNote };
}
