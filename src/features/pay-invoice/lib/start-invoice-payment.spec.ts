import type { KnownInvoice } from "@/entities/invoice";
import {
  type InvoicePaymentStart,
  startInvoicePayment,
} from "./start-invoice-payment";

const DECIMALS = 7;
const AMOUNT_STROOPS = 400_000_000n;
const FEE_STROOPS = 4_040_405n;
const checkRegistrationStatus = jest.fn();
const settleInvoicePayment = jest.fn();
const createCollectLink = jest.fn();

jest.mock("@/shared/lib/privacy-sdk/transact-context.js", () => ({
  getPrivacySdkClientOrThrow: () => ({
    checkRegistrationStatus,
    resolveTransferRecipient: async () => ({
      recipientPrivateAddressStpl1: "stpl1escrow",
      escrowSend: { nonceDecimal: "4" },
    }),
  }),
}));
jest.mock("../model/settle-invoice-payment", () => ({
  settleInvoicePayment: (input: unknown) => settleInvoicePayment(input),
}));
jest.mock("./settlement-ports", () => ({
  settlementPorts: (input: unknown) => input,
}));
jest.mock("./create-collect-link", () => ({
  createCollectLink: (input: unknown) => createCollectLink(input),
}));

const INVOICE: KnownInvoice = {
  known: true,
  asset: "CASSET",
  amount: "40",
  description: "",
  addressReveal: false,
  accountAddress: "GPAYEE",
  expiresAt: undefined,
  status: "free",
  acceptsPayments: true,
};

// NOTE: An unsigned invoice is payable only on a server without invoice payments, so these cases use such a server unless they test the signature.
function start(
  overrides: Partial<InvoicePaymentStart> = {},
): InvoicePaymentStart {
  return {
    senders: {
      transfer: jest.fn(async () => ({ txId: "tx-1" })),
      deposit: jest.fn(async () => ({ txId: "tx-2" })),
    },
    invoiceId: "invoice-1",
    invoice: { ...INVOICE, acceptsPayments: false },
    source: "private",
    asset: { assetId: "USDC", clientContract: "CASSET", decimals: DECIMALS, balanceStroops: 0n },
    fee: FEE_STROOPS,
    payerAccountAddress: "GPAYER",
    preparePayerKeys: async () => "stpl1payer",
    onSent: jest.fn(),
    onUnsettled: jest.fn(),
    onNotSent: jest.fn(),
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  checkRegistrationStatus.mockResolvedValue({ status: "registered" });
});

describe("startInvoicePayment", () => {
  it("refuses an invoice without the signature of the seller", async () => {
    const input = start({ invoice: INVOICE });
    await expect(startInvoicePayment(input)).resolves.toBe("invalidInvoice");
    expect(input.senders.transfer).not.toHaveBeenCalled();
  });

  it("marks a payment the server cannot confirm as sent", async () => {
    const input = start();
    await expect(startInvoicePayment(input)).resolves.toBeUndefined();
    expect(settleInvoicePayment).not.toHaveBeenCalled();
    expect(input.onSent).toHaveBeenCalledWith({ transactionId: "tx-1" });
  });

  it("gives the payee of a public payment a link to collect it", async () => {
    createCollectLink.mockResolvedValue("https://pay.example/link");
    const input = start({ source: "public" });
    await expect(startInvoicePayment(input)).resolves.toBeUndefined();
    expect(input.senders.deposit).toHaveBeenCalledWith(
      expect.objectContaining({
        payeePrivateAddress: "stpl1escrow",
        amountStroops: AMOUNT_STROOPS,
        feeStroops: FEE_STROOPS,
      }),
    );
    expect(createCollectLink).toHaveBeenCalledWith({
      payeeAccountAddress: "GPAYEE",
      nonce: "4",
      transactionId: "tx-2",
    });
    expect(input.onSent).toHaveBeenLastCalledWith({
      transactionId: "tx-2",
      escrowNonce: "4",
      paymentLinkUrl: "https://pay.example/link",
    });
  });

  it("does not pay an amount it cannot send exactly", async () => {
    const input = start({
      invoice: {
        ...INVOICE,
        acceptsPayments: false,
        amount: "123456789012.1234567",
      },
    });
    await expect(startInvoicePayment(input)).resolves.toBe("notBuilt");
    expect(input.senders.transfer).not.toHaveBeenCalled();
  });
});
