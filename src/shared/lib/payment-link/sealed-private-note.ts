export type SealedPrivateNote = {
  encryptedData: string;
  ephemeralX: string;
  ephemeralY: string;
  commitment: string;
};

export type OutputNoteEvent = {
  commitmentHashHex: string;
  createdEphemeralKey: readonly [string, string];
  ciphertext: readonly string[];
  tag?: string;
};

export function sealedPrivateNoteFromEvents(input: {
  recipientCommitment: string;
  events: readonly OutputNoteEvent[];
}): SealedPrivateNote | undefined {
  const commitment = input.recipientCommitment.trim().toLowerCase();
  const event = input.events.find(
    (item) => item.commitmentHashHex.trim().toLowerCase() === commitment,
  );
  if (!event) {
    return undefined;
  }
  const ephemeralX = event.createdEphemeralKey[0]?.trim() ?? "";
  const ephemeralY = event.createdEphemeralKey[1]?.trim() ?? "";
  if (!ephemeralX || !ephemeralY || event.ciphertext.length === 0) {
    return undefined;
  }
  return {
    encryptedData: event.ciphertext.join(""),
    ephemeralX,
    ephemeralY,
    commitment: event.commitmentHashHex,
  };
}
