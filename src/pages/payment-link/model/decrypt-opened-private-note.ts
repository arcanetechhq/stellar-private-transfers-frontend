import { recomputeOpenedNoteCommitment } from "@/shared/lib/invoice/recompute-opened-note-commitment";
import {
  PRIVATE_NOTE_KIND,
  type PrivatePaymentLinkRead,
} from "@/shared/lib/payment-link/payment-link-api";
import { decryptStellarOutputNote } from "@/shared/lib/private-data/decrypt-output-note";

export async function decryptOpenedPrivateNote(input: {
  read: PrivatePaymentLinkRead;
  spendScalarHex: string;
}): Promise<
  | {
      secret: string;
      nullifier: string;
      commitment: string;
      value: string;
      assetHi: string;
      assetLo: string;
      applicationId: string;
      recipientScalarHex: string;
      recomputedCommitment: string;
    }
  | undefined
> {
  if (!input.read.known || input.read.kind !== PRIVATE_NOTE_KIND) {
    return undefined;
  }
  const recipientScalarHex = input.spendScalarHex.trim();
  if (!recipientScalarHex) {
    return undefined;
  }
  try {
    const decrypted = await decryptStellarOutputNote({
      recipientScalarHex,
      encryptedData: input.read.encryptedData,
      ephemeralX: input.read.ephemeralX,
      ephemeralY: input.read.ephemeralY,
    });
    const recomputedCommitment = await recomputeOpenedNoteCommitment({
      secret: decrypted.secret,
      nullifier: decrypted.nullifier,
      value: decrypted.value,
      assetHi: decrypted.assetHi,
      assetLo: decrypted.assetLo,
      applicationId: decrypted.applicationId,
      recipientScalarHex,
    });
    return {
      secret: decrypted.secret,
      nullifier: decrypted.nullifier,
      commitment: decrypted.commitmentHex,
      value: decrypted.value,
      assetHi: decrypted.assetHi,
      assetLo: decrypted.assetLo,
      applicationId: decrypted.applicationId,
      recipientScalarHex,
      recomputedCommitment,
    };
  } catch {
    return undefined;
  }
}
