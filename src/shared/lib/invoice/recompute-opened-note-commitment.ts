import type { OpenedInvoicePaymentNote } from "./receipt-view";

export type OpenedNoteCommitmentFields = Pick<
  OpenedInvoicePaymentNote,
  "secret" | "nullifier"
> & {
  value?: string;
  assetHi?: string;
  assetLo?: string;
  applicationId?: string;
  recipientScalarHex?: string;
};

type NoteOpening = {
  secret: string;
  nullifier: string;
  value: string;
  assetHi: string;
  assetLo: string;
  applicationId: string;
  recipientScalarHex: string;
};

function trimField(value: string | undefined): string {
  return value?.trim() ?? "";
}

function openingFieldsOrEmpty(
  note: OpenedNoteCommitmentFields,
): NoteOpening | undefined {
  const opening: NoteOpening = {
    secret: trimField(note.secret),
    nullifier: trimField(note.nullifier),
    value: trimField(note.value),
    assetHi: trimField(note.assetHi),
    assetLo: trimField(note.assetLo),
    applicationId: trimField(note.applicationId),
    recipientScalarHex: trimField(note.recipientScalarHex),
  };
  if (Object.values(opening).some((field) => field.length === 0)) {
    return undefined;
  }
  return opening;
}

export async function recomputeOpenedNoteCommitment(
  note: OpenedNoteCommitmentFields,
): Promise<string> {
  const opening = openingFieldsOrEmpty(note);
  if (!opening) {
    return "";
  }
  const { commitmentHexFromNoteOpening } = await import(
    "@arcanetech/stellar-privacy-pool-zk-sdk"
  );
  return commitmentHexFromNoteOpening(opening);
}
