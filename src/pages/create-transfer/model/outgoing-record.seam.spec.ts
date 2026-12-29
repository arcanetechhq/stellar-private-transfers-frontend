import { createMemoryOutgoingRecordStore } from "@/shared/lib/payment-link/outgoing-record";
import { submitConfidentialTransferBesideLink } from "./submit-beside-payment-link";

const ACCOUNT = "GDSTRMSY2K2P3Y6Q2Q7N2K3N4N5N6N7N8N9NABCDEFGHIJKLMNOPQRSTU";
const ORIGIN = "https://pay.example";
const LINK_ID = "abc123link";
const SEALED = {
  encryptedData: "aa",
  ephemeralX: "11",
  ephemeralY: "22",
  commitment: "33",
};

describe("Seam: outgoing record on payment link create", () => {
  it("stores the sending on this client and does not send the record", async () => {
    const client = createMemoryOutgoingRecordStore();
    let createdNote: unknown;
    const result = await submitConfidentialTransferBesideLink({
      linkGeneration: true,
      registryStatus: "registered",
      appOrigin: ORIGIN,
      recipientTrim: ACCOUNT,
      amount: "25",
      asset: "USDC",
      outgoingRecords: client,
      submitTransfer: async () => ({
        txId: "tx-private",
        recipientCommitment: "33",
        recipientNullifier: "9001",
      }),
      readSealedPrivateNote: async () => SEALED,
      createPaymentLink: async (note) => {
        createdNote = note;
        return { linkId: LINK_ID };
      },
    });

    expect(createdNote).toEqual({ accountAddress: ACCOUNT, ...SEALED });
    expect(result.paymentLink).toBe(`${ORIGIN}/payment-links/${LINK_ID}`);
    expect(client.read(LINK_ID)).toEqual({
      linkId: LINK_ID,
      accountAddress: ACCOUNT,
      amount: "25",
      asset: "USDC",
      noteKind: "private note",
      nullifier: "9001",
      commitment: SEALED.commitment,
    });
  });

  it("does not store an outgoing record for an ordinary transfer", async () => {
    const client = createMemoryOutgoingRecordStore();
    const result = await submitConfidentialTransferBesideLink({
      linkGeneration: false,
      registryStatus: "registered",
      appOrigin: ORIGIN,
      recipientTrim: ACCOUNT,
      amount: "25",
      asset: "USDC",
      outgoingRecords: client,
      submitTransfer: async () => ({
        txId: "tx-ordinary",
        recipientNullifier: "9001",
      }),
    });

    expect(result.paymentLink).toBeUndefined();
    expect(client.read(LINK_ID)).toBeUndefined();
  });

  it("passes the payment link on when this client cannot store the record", async () => {
    const result = await submitConfidentialTransferBesideLink({
      linkGeneration: true,
      registryStatus: "registered",
      appOrigin: ORIGIN,
      recipientTrim: ACCOUNT,
      amount: "25",
      asset: "USDC",
      outgoingRecords: {
        remember: () => {
          throw new Error("storage is full");
        },
        read: jest.fn(),
      },
      submitTransfer: async () => ({
        txId: "tx-private",
        recipientCommitment: "33",
        recipientNullifier: "9001",
      }),
      readSealedPrivateNote: async () => SEALED,
      createPaymentLink: async () => ({ linkId: LINK_ID }),
    });

    expect(result.paymentLink).toBe(`${ORIGIN}/payment-links/${LINK_ID}`);
    expect(result.retryPaymentLink).toBeUndefined();
  });
});
