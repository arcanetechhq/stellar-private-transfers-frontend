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
  const matched = sealedPrivateNoteFromEvents({
    recipientCommitment: input.recipientCommitment,
    events,
  });
  if (matched) {
    return matched;
  }
  const fallbackCommitment = events[0]?.commitmentHashHex?.trim() ?? "";
  const fallback = fallbackCommitment
    ? sealedPrivateNoteFromEvents({
        recipientCommitment: fallbackCommitment,
        events,
      })
    : undefined;
  if (!fallback) {
    throw new Error("The payment link was not created.");
  }
  return fallback;
}
