import { createMemoryOutgoingRecordStore } from "@/shared/lib/payment-link/outgoing-record";
import { initialAddressRevealChoice } from "./address-reveal-choice";
import { completeInvoiceRegisteredPublicPayment } from "./complete-invoice-registered-public-payment";
import { createMemoryInvoiceOutgoingPaymentsStore } from "./invoice-outgoing-payments";
import type { InvoicePayGate } from "./invoice-pay-gate";

const INVOICE_ID = "invoice-registered-public-1";
const LINK_ID = "aabbccddeeff00112233445566778899aabbccddeeff00112233445566778899";
const PAYEE = "GPAYEEACCOUNTADDRESS00000000000000000000000000000000000";
const PAYER = "GPAYERACCOUNTADDRESS000000000000000000000000000000000000";
const ORIGIN = "https://pay.example";
const ASSET = "CASSET";
const READY_PUBLIC: InvoicePayGate = {
  source: "public",
  canPay: true,
  offeredSources: ["public"],
};

async function expectRegisteredPublicPayCreatesAndPresentsOnePaymentLink(): Promise<void> {
  const createCalls: unknown[] = [];
  const invoiceOutgoing = createMemoryInvoiceOutgoingPaymentsStore();
  const outgoing = createMemoryOutgoingRecordStore();
  let depositCalls = 0;

  const outcome = await completeInvoiceRegisteredPublicPayment({
    gate: READY_PUBLIC,
    invoiceId: INVOICE_ID,
    payerAccountAddress: PAYER,
    assetId: "USDC",
    assetTokenContract: ASSET,
    amountDisplay: 40,
    amount: "40",
    asset: ASSET,
    appOrigin: ORIGIN,
    reveal: initialAddressRevealChoice(),
    newLinkId: () => LINK_ID,
    fetchPayeeAccount: async () => PAYEE,
    resolvePayeePrivateAddress: async () => "stpl1registeredpayee",
    submitPublicDeposit: async () => {
      depositCalls += 1;
      return {
        txId: "tx-registered-public",
        recipientCommitment: LINK_ID,
      };
    },
    readSealedPrivateNote: async () => ({
      encryptedData: "aa",
      ephemeralX: "11",
      ephemeralY: "22",
      commitment: LINK_ID,
    }),
    createPaymentLink: async (note) => {
      createCalls.push(note);
      return { linkId: note.linkId };
    },
    outgoingRecords: outgoing,
    invoiceOutgoing,
  });

  expect(depositCalls).toBe(1);
  expect(outcome).toMatchObject({
    kind: "link_presented",
    paymentLinkUrl: `${ORIGIN}/payment-links/${LINK_ID}`,
    linkId: LINK_ID,
  });
  expect(createCalls).toHaveLength(1);
  expect(invoiceOutgoing.latestForInvoice(INVOICE_ID)?.linkId).toBe(LINK_ID);
}

describe("Seam: registered public invoice payment presents one payment link", () => {
  it(
    "creates and presents one payment link after a public deposit to a registered payee",
    expectRegisteredPublicPayCreatesAndPresentsOnePaymentLink,
  );
});
