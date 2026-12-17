import { fetchEscrowOutputNoteEvents } from "@arcanetech/privacy-sdk-stellar/transact";
import { getPrivacyTransactEnvironment } from "@/shared/lib/privacy-sdk/transact-context.js";
import { getRequiredPrivacyPoolContractId } from "@/shared/stellar/stellar-network-environment";
import {
  sealedPrivateNoteFromEvents,
  type SealedPrivateNote,
} from "./sealed-private-note";

export async function readSealedPrivateNoteAfterSubmit(input: {
  txId: string;
  recipientCommitment: string;
}): Promise<SealedPrivateNote> {
  const events = await fetchEscrowOutputNoteEvents({
    transactEnvironment: getPrivacyTransactEnvironment(),
    txId: input.txId,
    poolAddress: getRequiredPrivacyPoolContractId(),
  });
  const sealed = sealedPrivateNoteFromEvents({
    recipientCommitment: input.recipientCommitment,
    events,
  });
  if (!sealed) {
    throw new Error("The payment link was not created.");
  }
  return sealed;
}
