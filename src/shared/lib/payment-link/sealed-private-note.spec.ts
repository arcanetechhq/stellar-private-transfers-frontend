import { sealedPrivateNoteFromEvents } from "./sealed-private-note";

const FIELD_HEX_LENGTH = 32;
const RECIPIENT_COMMITMENT = "aa".repeat(FIELD_HEX_LENGTH);
const CHANGE_COMMITMENT = "bb".repeat(FIELD_HEX_LENGTH);

describe("Seam: sealed private note from a submitted transfer", () => {
  it("keeps only the sealed ciphertext for the recipient commitment", () => {
    const sealed = sealedPrivateNoteFromEvents({
      recipientCommitment: RECIPIENT_COMMITMENT.toUpperCase(),
      events: [
        {
          commitmentHashHex: CHANGE_COMMITMENT,
          createdEphemeralKey: ["change-x", "change-y"],
          ciphertext: ["cc", "dd"],
          tag: "change-tag",
        },
        {
          commitmentHashHex: RECIPIENT_COMMITMENT,
          createdEphemeralKey: ["ephemeral-x", "ephemeral-y"],
          ciphertext: ["11", "22"],
          tag: "recipient-tag",
        },
      ],
    });

    expect(sealed).toEqual({
      encryptedData: "1122",
      ephemeralX: "ephemeral-x",
      ephemeralY: "ephemeral-y",
      commitment: RECIPIENT_COMMITMENT,
    });
    expect(sealed).not.toHaveProperty("tag");
    expect(sealed).not.toHaveProperty("openedSecret");
    expect(sealed).not.toHaveProperty("nullifier");
    expect(sealed).not.toHaveProperty("value");
  });

  it("returns nothing when the recipient commitment is not in the events", () => {
    expect(
      sealedPrivateNoteFromEvents({
        recipientCommitment: RECIPIENT_COMMITMENT,
        events: [],
      }),
    ).toBeUndefined();
  });
});
