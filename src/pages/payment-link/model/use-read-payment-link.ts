import { useState } from "react";
import { useAppSelector } from "@/store";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useWalletPrivateAddress } from "@/features/register-private-address";
import { readOwnedPrivatePaymentLink } from "@/shared/lib/payment-link/payment-link-api";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import {
  privatePaymentLinkView,
  type PrivatePaymentLinkView,
} from "./private-payment-link-view";
import { signPaymentLinkProof } from "./sign-payment-link-proof";

export function useReadPaymentLink(linkId: string): {
  view: PrivatePaymentLinkView;
  busy: boolean;
  readNote: () => Promise<void>;
} {
  const publicKey = useAppSelector(selectWalletPublicKey) ?? "";
  const { privateAddressStpl1 } = useWalletPrivateAddress();
  const [view, setView] = useState<PrivatePaymentLinkView>({
    heading: "Unknown link",
  });
  const [busy, setBusy] = useState(false);

  async function readNote(): Promise<void> {
    if (!publicKey || !privateAddressStpl1) {
      setView({ heading: "Unknown link" });
      return;
    }
    setBusy(true);
    try {
      const read = await readOwnedPrivatePaymentLink({
        linkId,
        accountAddress: publicKey,
        privateAddress: privateAddressStpl1,
        apiBaseUrl: getRequiredApiBaseUrl(),
        sign: (message) =>
          signPaymentLinkProof({ message, accountAddress: publicKey }),
      });
      setView(privatePaymentLinkView(read));
    } catch {
      setView({ heading: "Unknown link" });
    } finally {
      setBusy(false);
    }
  }

  return { view, busy, readNote };
}
