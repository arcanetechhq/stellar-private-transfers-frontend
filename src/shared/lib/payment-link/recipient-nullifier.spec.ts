import { recipientNullifierFromOutputRecords } from "./recipient-nullifier";

describe("Seam: nullifier on the note the sender built", () => {
  it("keeps the recipient note nullifier and not the change note", () => {
    expect(
      recipientNullifierFromOutputRecords([
        { coinNote: { nullifier: "9001" } },
        { coinNote: { nullifier: "1111" } },
      ]),
    ).toBe("9001");
  });

  it("has no nullifier when the built note does not carry one", () => {
    expect(recipientNullifierFromOutputRecords([{}])).toBeUndefined();
  });
});
