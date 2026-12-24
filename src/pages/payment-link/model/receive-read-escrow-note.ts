import { fetchEscrowOutputNoteEvents } from "@arcanetech/privacy-sdk-stellar/transact";
import type { AppDispatch } from "@/store";
import { runEscrowSweepClaim } from "@/features/claim-escrow-notes/lib/run-escrow-sweep-claim";
import type { EscrowClaimAssetCatalogEntry } from "@/features/claim-escrow-notes/lib/pending-escrow-asset-claims";
import { getPrivacyTransactEnvironment } from "@/shared/lib/privacy-sdk/transact-context";
import { getRequiredPrivacyPoolContractId } from "@/shared/stellar/stellar-network-environment";
import { receiveEscrowNoteIntoPrivateBalance } from "./receive-escrow-note";

export async function receiveReadEscrowNote(input: {
  dispatch: AppDispatch;
  catalog: readonly EscrowClaimAssetCatalogEntry[];
  walletPublicKey: string;
  privateAddress: string;
  nonce: string;
  transactionId: string;
}): Promise<void> {
  const poolAddress = getRequiredPrivacyPoolContractId();
  const events = await fetchEscrowOutputNoteEvents({
    transactEnvironment: getPrivacyTransactEnvironment(),
    txId: input.transactionId,
    poolAddress,
  });
  await receiveEscrowNoteIntoPrivateBalance({
    nonce: input.nonce,
    transactionId: input.transactionId,
    events,
    sweep: (note) =>
      runEscrowSweepClaim({
        dispatch: input.dispatch,
        walletPublicKey: input.walletPublicKey,
        registeredPrivateAddress: input.privateAddress,
        catalog: input.catalog,
        note: {
          blindedRecipientTag: "payment-link",
          txId: note.transactionId,
          poolAddress,
          seq: note.seq,
          escrowNonce: note.nonce,
          createdAt: new Date(0).toISOString(),
        },
      }),
  });
}
