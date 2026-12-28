import type { InvoiceRead } from "./invoice-api";
import {
  checkInvoicePayment,
  type InvoicePaymentEvidence,
} from "./invoice-payment-check";
import { invoiceSellerSignatureHolds } from "./invoice-seller-signature";

jest.mock("./invoice-seller-signature", () => ({
  invoiceSellerSignatureHolds: jest.fn(),
}));

const SELLER = "GSELLER";
const ASSET = "CASSET";
const POOL = "CPOOL";
const COMMITMENT = "ab12";
const OTHER_COMMITMENT = "cd34";
const INVOICE_TIME = "2026-12-28T12:00:00.000Z";

const TERMS = {
  accountAddress: SELLER,
  asset: ASSET,
  amount: "40",
  description: "Coffee",
  addressReveal: true,
  expiresInDays: 7,
  time: INVOICE_TIME,
};

const INVOICE: Extract<InvoiceRead, { known: true }> = {
  known: true,
  ...TERMS,
  expiresAt: undefined,
  signature: "seller-signature",
};

const NOTE = {
  asset: ASSET,
  value: "400000000",
  recomputedCommitment: COMMITMENT,
};

const TRANSACTION = {
  txHash: "tx-1",
  status: "success" as const,
  createdAt: "2026-12-28T12:05:00.000Z",
  invokedPoolContractId: POOL,
  commitments: [OTHER_COMMITMENT, COMMITMENT],
};

function evidence(
  overrides: Partial<InvoicePaymentEvidence> = {},
): InvoicePaymentEvidence {
  return {
    walletAddress: SELLER,
    poolContract: POOL,
    linkCommitment: `0x${COMMITMENT.toUpperCase()}`,
    note: NOTE,
    transaction: TRANSACTION,
    invoice: INVOICE,
    ...overrides,
  };
}

type Case = [string, Partial<InvoicePaymentEvidence>];

const NO_PAYMENT: Case[] = [
  ["the note was not opened", { note: undefined }],
  [
    "the note does not produce the commitment of the link",
    { note: { ...NOTE, recomputedCommitment: OTHER_COMMITMENT } },
  ],
  [
    "the commitment could not be computed",
    { note: { ...NOTE, recomputedCommitment: "" }, linkCommitment: "" },
  ],
  ["the transaction was not found", { transaction: undefined }],
  [
    "the transaction failed",
    { transaction: { ...TRANSACTION, status: "failed" } },
  ],
  [
    "the transaction went to another pool",
    { transaction: { ...TRANSACTION, invokedPoolContractId: "COTHER" } },
  ],
  [
    "the pool of the transaction is unknown",
    { transaction: { ...TRANSACTION, invokedPoolContractId: undefined } },
  ],
  [
    "the note is not in the transaction",
    { transaction: { ...TRANSACTION, commitments: [OTHER_COMMITMENT] } },
  ],
  [
    "the notes of the transaction are unknown",
    { transaction: { ...TRANSACTION, commitments: undefined } },
  ],
];

const NOT_THIS_INVOICE: Case[] = [
  ["the invoice could not be read", { invoice: undefined }],
  ["the invoice has expired", { invoice: { known: false, expired: true } }],
  ["the invoice belongs to another wallet", { walletAddress: "GOTHER" }],
  [
    "the amount is not the one the seller signed",
    { invoice: { ...INVOICE, amount: "39" } },
  ],
  [
    "the transfer is older than the invoice",
    {
      transaction: { ...TRANSACTION, createdAt: "2026-12-28T11:00:00.000Z" },
    },
  ],
  [
    "the time of the transfer is unknown",
    { transaction: { ...TRANSACTION, createdAt: undefined } },
  ],
];

beforeEach(() => {
  jest
    .mocked(invoiceSellerSignatureHolds)
    .mockImplementation(async (terms) => terms.amount === TERMS.amount);
});

describe("checkInvoicePayment", () => {
  it("confirms a note of the invoiced amount that is in a successful pool transaction", async () => {
    await expect(checkInvoicePayment(evidence())).resolves.toEqual({
      status: "confirmed",
      received: { asset: ASSET, amount: "40" },
    });
  });

  it.each([
    {
      name: "a smaller amount",
      note: { ...NOTE, value: "1" },
      amount: "0.0000001",
    },
    {
      name: "a larger amount",
      note: { ...NOTE, value: "500000000" },
      amount: "50",
    },
    { name: "another asset", note: { ...NOTE, asset: "COTHER" }, amount: "40" },
  ])("reports $name and what was received", async ({ note, amount }) => {
    await expect(checkInvoicePayment(evidence({ note }))).resolves.toEqual({
      status: "mismatched",
      received: { asset: note.asset, amount },
    });
  });

  it.each(NO_PAYMENT)(
    "does not count a payment when %s",
    async (_name, overrides) => {
      await expect(checkInvoicePayment(evidence(overrides))).resolves.toEqual({
        status: "unchecked",
      });
    },
  );

  it.each(NOT_THIS_INVOICE)(
    "shows the received money but does not confirm the invoice when %s",
    async (_name, overrides) => {
      await expect(checkInvoicePayment(evidence(overrides))).resolves.toEqual({
        status: "unchecked",
        received: { asset: ASSET, amount: "40" },
      });
    },
  );

  it("allows for a clock that runs slightly ahead on the seller's device", async () => {
    const transaction = {
      ...TRANSACTION,
      createdAt: "2026-12-28T11:58:00.000Z",
    };
    await expect(
      checkInvoicePayment(evidence({ transaction })),
    ).resolves.toMatchObject({ status: "confirmed" });
  });
});
