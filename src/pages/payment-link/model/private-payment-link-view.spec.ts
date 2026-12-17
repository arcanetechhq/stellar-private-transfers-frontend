import { receiveEscrowNoteIntoPrivateBalance } from "./receive-escrow-note";
import {
  privatePaymentLinkView,
  readPaymentLinkForViewer,
} from "./private-payment-link-view";

describe("Seam: owner reads a private payment link", () => {
  it("shows the sealed private note without payment facts that were not returned", () => {
    const view = privatePaymentLinkView({
      known: true,
      kind: "private note",
      encryptedData: "aabb",
      ephemeralX: "ex",
      ephemeralY: "ey",
      commitment: "cc",
    });

    expect(view).toEqual({
      heading: "private note",
      encryptedData: "aabb",
    });
    expect(view).not.toHaveProperty("amount");
    expect(view).not.toHaveProperty("accountAddress");
    expect(view).not.toHaveProperty("privateAddress");
  });

  it("shows the same unknown link when the read is refused", () => {
    expect(privatePaymentLinkView({ known: false })).toEqual({
      heading: "Unknown link",
    });
  });

  it("looks unknown until a private address is registered", async () => {
    let reads = 0;
    const beforeRegistration = await readPaymentLinkForViewer({
      readOwned: async () => {
        reads += 1;
        return {
          known: true,
          kind: "escrow note",
          nonce: "4",
          transactionId: "tx-escrow",
        };
      },
    });
    const stranger = privatePaymentLinkView({ known: false });
    expect(reads).toBe(0);
    expect(beforeRegistration).toEqual(stranger);
  });

  it("shows the escrow note after the read and does not receive it", async () => {
    const swept: string[] = [];
    const view = await readPaymentLinkForViewer({
      privateAddress: "stpl1registered",
      readOwned: async () => ({
        known: true,
        kind: "escrow note",
        nonce: "4",
        transactionId: "tx-escrow",
      }),
    });
    expect(view).toEqual({
      heading: "escrow note",
      nonce: "4",
      transactionId: "tx-escrow",
    });
    expect(view).not.toHaveProperty("accountAddress");
    expect(view).not.toHaveProperty("privateAddress");
    expect(swept).toEqual([]);
    await receiveEscrowNoteIntoPrivateBalance({
      nonce: view.nonce ?? "",
      transactionId: view.transactionId ?? "",
      events: [{ outputIndex: 0 }],
      sweep: async (note) => {
        swept.push(`${note.transactionId}:${note.nonce}`);
      },
    });
    expect(swept).toEqual(["tx-escrow:4"]);
  });
});
