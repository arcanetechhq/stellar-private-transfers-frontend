import { ordinaryUnregisteredNotice } from "@/pages/create-transfer/model/ordinary-unregistered-notice";
import { ESCROW_NOTE_KIND } from "@/shared/lib/payment-link/payment-link-api";
import { createMemoryOutgoingRecordStore } from "@/shared/lib/payment-link/outgoing-record";
import { initialAddressRevealChoice } from "./address-reveal-choice";
import { completeInvoicePrivatePayment } from "./complete-invoice-private-payment";
import { completeInvoicePublicPayment } from "./complete-invoice-public-payment";
import { createMemoryInvoiceOutgoingPaymentsStore } from "./invoice-outgoing-payments";
import { invoicePayNotice } from "./invoice-pay-notice";
import type { InvoicePayGate } from "./invoice-pay-gate";

const INVOICE_ID = "invoice-unregistered-1";
const LINK_ID = "ccddeeffccddeeffccddeeffccddeeffccddeeffccddeeffccddeeffccddeeff";
const PAYEE = "GPAYEEACCOUNTADDRESS00000000000000000000000000000000000";
const PAYER = "GPAYERACCOUNTADDRESS000000000000000000000000000000000000";
const ORIGIN = "https://pay.example";
const ASSET = "CASSET";
const ESCROW_PRIVATE = "stpl1escrowderivedpayeeaddress";
const READY_PRIVATE: InvoicePayGate = {
  source: "private",
  canPay: true,
  offeredSources: ["private", "public"],
};
const READY_PUBLIC: InvoicePayGate = {
  source: "public",
  canPay: true,
  offeredSources: ["public"],
};

function expectPayerSeesTodaysUnregisteredNotice(): void {
  expect(invoicePayNotice({ payeeRegistryStatus: "unregistered" })).toEqual(
    ordinaryUnregisteredNotice(),
  );
  expect(invoicePayNotice({ payeeRegistryStatus: "registered" })).toBeUndefined();
  expect(ordinaryUnregisteredNotice()).toEqual({
    title: "Recipient is not registered",
    description:
      "You can still send privately. The recipient claims the funds after they register.",
  });
}

async function expectPrivatePayToUnregisteredCreatesEscrowLinkNotPrivate(): Promise<void> {
  const createEscrowCalls: unknown[] = [];
  const createPrivateCalls: unknown[] = [];
  const invoiceOutgoing = createMemoryInvoiceOutgoingPaymentsStore();
  const outgoing = createMemoryOutgoingRecordStore();

  const outcome = await completeInvoicePrivatePayment({
    gate: READY_PRIVATE,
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
    submitOrdinaryTransfer: async () => ({
      txId: "tx-escrow-private",
      recipientNullifier: "",
      recipientCommitment: "",
      escrowNonce: "4",
    }),
    readSealedPrivateNote: async () => {
      throw new Error("escrow payments have no sealed private note");
    },
    createPaymentLink: async (note) => {
      createPrivateCalls.push(note);
      return { linkId: note.linkId };
    },
    createEscrowPaymentLink: async (note) => {
      createEscrowCalls.push(note);
      return { linkId: note.linkId ?? LINK_ID };
    },
    outgoingRecords: outgoing,
    invoiceOutgoing,
  });

  expect(outcome).toMatchObject({
    kind: "link_presented",
    paymentLinkUrl: `${ORIGIN}/payment-links/${LINK_ID}`,
    linkId: LINK_ID,
  });
  expect(createPrivateCalls).toHaveLength(0);
  expect(createEscrowCalls).toEqual([
    {
      accountAddress: PAYEE,
      nonce: "4",
      transactionId: "tx-escrow-private",
      linkId: LINK_ID,
      invoiceId: INVOICE_ID,
      asset: ASSET,
      amount: "40",
      revealedAccountAddress: PAYER,
    },
  ]);
  expect(outgoing.read(LINK_ID)?.noteKind).toBe(ESCROW_NOTE_KIND);
  expect(invoiceOutgoing.latestForInvoice(INVOICE_ID)?.linkId).toBe(LINK_ID);
}

async function expectPublicPayToUnregisteredCreatesEscrowLink(): Promise<void> {
  const createEscrowCalls: unknown[] = [];
  const invoiceOutgoing = createMemoryInvoiceOutgoingPaymentsStore();

  const outcome = await completeInvoicePublicPayment({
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
    resolvePayeeDepositTarget: async () => ({
      payeePrivateAddress: ESCROW_PRIVATE,
      escrowNonce: "9",
    }),
    submitPublicDeposit: async (arguments_) => {
      expect(arguments_.payeePrivateAddress).toBe(ESCROW_PRIVATE);
      return { txId: "tx-escrow-public" };
    },
    createEscrowPaymentLink: async (note) => {
      createEscrowCalls.push(note);
      return { linkId: note.linkId ?? LINK_ID };
    },
    invoiceOutgoing,
  });

  expect(outcome).toMatchObject({
    kind: "link_presented",
    paymentLinkUrl: `${ORIGIN}/payment-links/${LINK_ID}`,
    linkId: LINK_ID,
  });
  expect(createEscrowCalls).toEqual([
    {
      accountAddress: PAYEE,
      nonce: "9",
      transactionId: "tx-escrow-public",
      linkId: LINK_ID,
      invoiceId: INVOICE_ID,
      asset: ASSET,
      amount: "40",
      revealedAccountAddress: PAYER,
    },
  ]);
  expect(invoiceOutgoing.latestForInvoice(INVOICE_ID)?.linkId).toBe(LINK_ID);
}

describe("Seam: unregistered invoice payee receives from the overview", () => {
  it(
    "shows today's unregistered-recipient notice on the invoice page",
    expectPayerSeesTodaysUnregisteredNotice,
  );
  it(
    "turns a private payment to an unregistered payee into the ordinary escrow send and escrow receipt link",
    expectPrivatePayToUnregisteredCreatesEscrowLinkNotPrivate,
  );
  it(
    "turns a public payment to an unregistered payee into the ordinary escrow send and escrow receipt link",
    expectPublicPayToUnregisteredCreatesEscrowLink,
  );
});
