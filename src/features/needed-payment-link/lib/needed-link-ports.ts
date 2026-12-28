import { readOperationOutcome } from "@/entities/pending-private-operation";
import {
  createEscrowTransferLink,
  createPrivateTransferLink,
} from "@/shared/lib/payment-link/create-transfer-link";
import { thisClientOutgoingRecords } from "@/shared/lib/payment-link/outgoing-record";
import { paymentAppOrigin } from "@/shared/lib/payment-link/payment-app-origin";
import {
  postEscrowPaymentLink,
  postPrivatePaymentLink,
} from "@/shared/lib/payment-link/payment-link-api";
import { readSealedPrivateNoteAfterSubmit } from "@/shared/lib/payment-link/read-sealed-private-note";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import type { NeededLinkPorts, SentLink } from "../model/create-needed-links";
import { thisClientNeededLinks } from "../model/needed-links";
import { isOpenInForm } from "../model/track-needed-link";

function createLink(link: SentLink): Promise<string> {
  const apiBaseUrl = getRequiredApiBaseUrl();
  const transfer = {
    accountAddress: link.accountAddress,
    appOrigin: paymentAppOrigin(),
  };
  if (link.escrowNonce) {
    return createEscrowTransferLink({
      ...transfer,
      txId: link.transactionId,
      escrowNonce: link.escrowNonce,
      createEscrowPaymentLink: (note) =>
        postEscrowPaymentLink({ ...note, apiBaseUrl }),
    });
  }
  return createPrivateTransferLink({
    ...transfer,
    amount: link.amount,
    asset: link.asset,
    nullifier: link.recipientNullifier,
    outgoingRecords: thisClientOutgoingRecords(),
    readSealedPrivateNote: () =>
      readSealedPrivateNoteAfterSubmit({
        txId: link.transactionId,
        recipientCommitment: link.recipientCommitment,
      }),
    createPaymentLink: (note) =>
      postPrivatePaymentLink({ ...note, apiBaseUrl }),
  });
}

export function neededLinkPorts(): NeededLinkPorts {
  return {
    links: thisClientNeededLinks(),
    readOutcome: readOperationOutcome,
    createLink,
    isOpenInForm,
    now: () => new Date(),
  };
}
