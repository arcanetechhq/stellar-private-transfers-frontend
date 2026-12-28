import { checkInvoicePayment } from "@/shared/lib/invoice/invoice-payment-check";
import { getInvoice } from "@/shared/lib/invoice/invoice-api";
import type { PrivatePaymentLinkRead } from "@/shared/lib/payment-link/payment-link-api";
import { loadInvoicePaymentCheck } from "./load-invoice-payment-check";

const getTransactionDetails = jest.fn();

jest.mock("@arcanetech/privacy-sdk-stellar", () => ({
  assetLegToTokenAddress: (high: string, low: string) => `C${high}${low}`,
}));
jest.mock("@/shared/lib/privacy-sdk/transact-context.js", () => ({
  getPrivacySdkClientOrThrow: () => ({ getTransactionDetails }),
}));
jest.mock("@/shared/stellar/stellar-network-environment", () => ({
  getRequiredApiBaseUrl: () => "https://api.test",
  getRequiredPrivacyPoolContractId: () => "CPOOL",
}));
jest.mock("@/shared/lib/invoice/invoice-api", () => ({
  getInvoice: jest.fn(),
}));
jest.mock("@/shared/lib/invoice/invoice-payment-check", () => ({
  checkInvoicePayment: jest.fn(),
}));

const READ: PrivatePaymentLinkRead = {
  known: true,
  kind: "private note",
  encryptedData: "aabb",
  ephemeralX: "ex",
  ephemeralY: "ey",
  commitment: "cc",
  invoiceId: "invoice-1",
  transactionId: "tx-1",
};
const NOTE = {
  value: "400000000",
  assetHi: "1",
  assetLo: "2",
  recomputedCommitment: "cc",
};
const INVOICE = { known: false, expired: true } as const;
const TRANSACTION = { txHash: "tx-1", status: "success" };

function load(
  overrides: Partial<Parameters<typeof loadInvoicePaymentCheck>[0]>,
) {
  return loadInvoicePaymentCheck({
    read: READ,
    walletAddress: "GSELLER",
    decrypted: NOTE,
    ...overrides,
  });
}

beforeEach(() => {
  jest.resetAllMocks();
  getTransactionDetails.mockResolvedValue(TRANSACTION);
  jest.mocked(getInvoice).mockResolvedValue(INVOICE);
  jest.mocked(checkInvoicePayment).mockResolvedValue({ status: "unchecked" });
});

describe("loadInvoicePaymentCheck", () => {
  it("checks the opened note against the network and the invoice, not the payer's words", async () => {
    await load({});
    expect(checkInvoicePayment).toHaveBeenCalledWith({
      walletAddress: "GSELLER",
      poolContract: "CPOOL",
      linkCommitment: "cc",
      note: { asset: "C12", value: "400000000", recomputedCommitment: "cc" },
      transaction: TRANSACTION,
      invoice: INVOICE,
    });
  });

  it("passes on that the network or the invoice did not answer", async () => {
    getTransactionDetails.mockRejectedValue(new Error("not found"));
    jest.mocked(getInvoice).mockRejectedValue(new Error("offline"));
    await load({});
    expect(checkInvoicePayment).toHaveBeenCalledWith(
      expect.objectContaining({ transaction: undefined, invoice: undefined }),
    );
  });

  it("stays unchecked when the check itself fails", async () => {
    jest.mocked(checkInvoicePayment).mockRejectedValue(new Error("broken"));
    await expect(load({})).resolves.toEqual({ status: "unchecked" });
  });

  it.each<[string, Parameters<typeof load>[0]]>([
    ["the note was not opened", { decrypted: undefined }],
    [
      "there is no transaction",
      { read: { ...READ, transactionId: undefined } },
    ],
    [
      "the link holds an escrow note",
      {
        read: {
          known: true,
          kind: "escrow note",
          nonce: "4",
          transactionId: "tx-1",
          invoiceId: "invoice-1",
        },
      },
    ],
  ])("asks nobody and stays unchecked when %s", async (_name, overrides) => {
    await expect(load(overrides)).resolves.toEqual({ status: "unchecked" });
    expect(getTransactionDetails).not.toHaveBeenCalled();
  });
});
