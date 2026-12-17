import { createMemoryOutgoingRecordStore } from "@/shared/lib/payment-link/outgoing-record";
import { paymentLinkTransferFields } from "@/pages/create-transfer/model/payment-link-transfer";
import {
  createInvoicePaymentLinkAfterOrdinaryTransfer,
  presentInvoicePaymentLink,
} from "./create-invoice-payment-link";
import { createMemoryInvoiceOutgoingPaymentsStore } from "./invoice-outgoing-payments";

const INVOICE_ID = "invoice-1";
const LINK_ID = "aabb".repeat(16);
const PAYEE = "GPAYEEACCOUNTADDRESS00000000000000000000000000000000000";
const PAYER = "GPAYERACCOUNTADDRESS000000000000000000000000000000000000";
const ORIGIN = "https://pay.example";
const SEALED = {
  encryptedData: "aa",
  ephemeralX: "11",
  ephemeralY: "22",
  commitment: "33",
};

async function expectOrdinaryTransferCreatesOnePaymentLinkWithoutTheMemo(): Promise<void> {
  const createCalls: unknown[] = [];
  const outgoing = createMemoryOutgoingRecordStore();
  const invoiceOutgoing = createMemoryInvoiceOutgoingPaymentsStore();
  const result = await createInvoicePaymentLinkAfterOrdinaryTransfer({
    invoiceId: INVOICE_ID,
    payeeAccountAddress: PAYEE,
    amount: "40",
    asset: "CASSET",
    appOrigin: ORIGIN,
    nullifier: "9001",
    userData: {
      invoiceId: INVOICE_ID,
      paymentLinkId: LINK_ID,
      revealedAccountAddress: PAYER,
    },
    sealedNote: SEALED,
    createPaymentLink: async (note) => {
      createCalls.push(note);
      return { linkId: note.linkId };
    },
    outgoingRecords: outgoing,
    invoiceOutgoing,
  });

  expect(result.paymentLinkTransferMark).toEqual(paymentLinkTransferFields(false));
  expect(result.paymentLinkTransferMark).toEqual({});
  expect(result).toEqual({
    linkId: LINK_ID,
    paymentLinkUrl: `${ORIGIN}/payment-links/${LINK_ID}`,
    paymentLinkTransferMark: {},
  });
  expect(createCalls).toHaveLength(1);
  expect(createCalls[0]).toMatchObject({
    linkId: LINK_ID,
    invoiceId: INVOICE_ID,
    accountAddress: PAYEE,
    revealedAccountAddress: PAYER,
    commitment: SEALED.commitment,
  });
  expect(outgoing.read(LINK_ID)).toMatchObject({
    linkId: LINK_ID,
    nullifier: "9001",
  });
  expect(invoiceOutgoing.latestForInvoice(INVOICE_ID)?.linkId).toBe(LINK_ID);
}

async function expectALostCreateResponseIsRetriedAsTheSameLink(): Promise<void> {
  let attempts = 0;
  const create = async () => {
    attempts += 1;
    if (attempts === 1) {
      throw new Error("The payment link was not created.");
    }
    return {
      linkId: LINK_ID,
      paymentLinkUrl: `${ORIGIN}/payment-links/${LINK_ID}`,
      paymentLinkTransferMark: {} as const,
    };
  };
  await expect(presentInvoicePaymentLink({ create })).rejects.toThrow(
    "The payment link was not created.",
  );
  const presented = await presentInvoicePaymentLink({ create });
  expect(presented.linkId).toBe(LINK_ID);
  expect(attempts).toBe(2);
}

describe("Seam: invoice payment creates one payment link", () => {
  it(
    "creates the payment link after an ordinary transfer and does not mark it as a payment-link transfer",
    expectOrdinaryTransferCreatesOnePaymentLinkWithoutTheMemo,
  );
  it(
    "repeats creation of that same link rather than starting a second payment",
    expectALostCreateResponseIsRetriedAsTheSameLink,
  );
});
