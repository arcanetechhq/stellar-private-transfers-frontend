import {
  submitTransferBesidePaymentLink,
  type EscrowPaymentLinkNote,
} from "./payment-link-transfer";

const ACCOUNT = "GDSTRMSY2K2P3Y6Q2Q7N2K3N4N5N6N7N8N9NABCDEFGHIJKLMNOPQRSTU";
const ORIGIN = "https://pay.example";
const LINK_ID = "abc123link";
const LINK = `${ORIGIN}/payment-links/${LINK_ID}`;
const SEALED = {
  encryptedData: "aa",
  ephemeralX: "11",
  ephemeralY: "22",
  commitment: "33",
};

function failingOnce() {
  return jest
    .fn<Promise<{ linkId: string }>, [EscrowPaymentLinkNote | object]>()
    .mockRejectedValueOnce(new Error("The payment link was not created."))
    .mockResolvedValue({ linkId: LINK_ID });
}

async function sendWithFailingLink(kind: "registered" | "unregistered") {
  const submitTransfer = jest.fn(async () => ({
    txId: "tx-sent",
    ...(kind === "unregistered" ? { escrowNonce: "4" } : {}),
  }));
  const createPaymentLink = failingOnce();
  const createEscrowPaymentLink = failingOnce();
  const result = await submitTransferBesidePaymentLink({
    linkGeneration: true,
    registryStatus: kind,
    accountAddress: ACCOUNT,
    appOrigin: ORIGIN,
    submitTransfer,
    readSealedPrivateNote: async () => SEALED,
    createPaymentLink,
    createEscrowPaymentLink,
  });
  return { result, submitTransfer, createPaymentLink, createEscrowPaymentLink };
}

describe("A payment link that failed after the transfer was sent", () => {
  beforeEach(() => {
    jest.spyOn(console, "error").mockImplementation(jest.fn());
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("reports a sent transfer without a link", async () => {
    const { result } = await sendWithFailingLink("registered");
    expect(result).toEqual({
      txId: "tx-sent",
      retryPaymentLink: expect.any(Function),
    });
  });

  it("creates the link again without sending the money again", async () => {
    const sent = await sendWithFailingLink("registered");
    await expect(sent.result.retryPaymentLink?.()).resolves.toBe(LINK);
    expect(sent.submitTransfer).toHaveBeenCalledTimes(1);
    expect(sent.createPaymentLink).toHaveBeenCalledTimes(2);
  });

  it("creates an escrow link again for the same transaction", async () => {
    const sent = await sendWithFailingLink("unregistered");
    await expect(sent.result.retryPaymentLink?.()).resolves.toBe(LINK);
    expect(sent.submitTransfer).toHaveBeenCalledTimes(1);
    const note = {
      accountAddress: ACCOUNT,
      nonce: "4",
      transactionId: "tx-sent",
    };
    expect(sent.createEscrowPaymentLink.mock.calls).toEqual([[note], [note]]);
  });
});
