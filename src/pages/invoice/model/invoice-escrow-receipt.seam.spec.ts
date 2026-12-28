import { ESCROW_NOTE_KIND } from "@/shared/lib/payment-link/payment-link-api";
import {
  assessReceiptCommitment,
  receiptViewForViewer,
} from "@/shared/lib/invoice/receipt-view";
import { paymentLinkPageAfterRead } from "@/shared/lib/payment-link/private-payment-link-view";
import { invoiceEscrowClaimChannel } from "./invoice-escrow-claim-channel";

const INVOICE_ID = "invoice-unregistered-1";
const LINK_ID =
  "ccddeeffccddeeffccddeeffccddeeffccddeeffccddeeffccddeeffccddeeff";
const PAYER = "GPAYERACCOUNTADDRESS000000000000000000000000000000000000";
const ASSET = "CASSET";

async function expectEscrowReceiptHidesAddressUntilOpenableAndDoesNotReceive(): Promise<void> {
  const beforeOpen = await paymentLinkPageAfterRead({
    read: { known: false },
    lookupNullifier: async () => false,
  });
  expect(beforeOpen).toEqual({ heading: "Unknown link" });

  const opened = await paymentLinkPageAfterRead({
    read: {
      known: true,
      kind: ESCROW_NOTE_KIND,
      nonce: "4",
      transactionId: "tx-escrow-private",
      invoiceId: INVOICE_ID,
      asset: ASSET,
      amount: "40",
      revealedAccountAddress: PAYER,
    },
    openedInvoicePayment: {
      asset: ASSET,
      amount: "40",
      invoiceId: INVOICE_ID,
      paymentLinkId: LINK_ID,
      revealedAccountAddress: PAYER,
      commitment: "",
      secret: "",
      nullifier: "",
    },
    recomputeCommitment: () => "",
    viewer: "payee",
    lookupNullifier: async () => false,
  });
  expect(opened).toEqual({
    heading: "Receipt",
    asset: ASSET,
    amount: "40",
    invoiceId: INVOICE_ID,
    paymentLinkId: LINK_ID,
    revealedAccountAddress: PAYER,
    showRead: false,
    showReceive: false,
    spent: false,
    payment: { status: "unchecked" },
  });
  expect(
    assessReceiptCommitment({
      opened: {
        asset: ASSET,
        amount: "40",
        invoiceId: INVOICE_ID,
        paymentLinkId: LINK_ID,
        revealedAccountAddress: PAYER,
        commitment: "",
        secret: "",
        nullifier: "",
      },
      recomputeCommitment: () => "",
    }),
  ).toBe("absent");
}

function expectPayeeReceivesEscrowInvoiceFromOverviewNotReceipt(): void {
  const receipt = receiptViewForViewer({
    isOwner: true,
    opened: {
      asset: ASSET,
      amount: "40",
      invoiceId: INVOICE_ID,
      paymentLinkId: LINK_ID,
      revealedAccountAddress: PAYER,
      commitment: "",
      secret: "",
      nullifier: "",
    },
    commitmentCheck: "absent",
    viewer: "payee",
  });
  expect(receipt).toMatchObject({ heading: "Receipt", showReceive: false });
  expect(invoiceEscrowClaimChannel()).toBe("overview");
}

describe("Seam: escrow invoice receipt and overview claim", () => {
  it(
    "keeps the revealed address hidden until the escrow receipt can be opened and never offers Receive",
    expectEscrowReceiptHidesAddressUntilOpenableAndDoesNotReceive,
  );
  it(
    "receives the escrow invoice note from the overview after registration, not from the receipt",
    expectPayeeReceivesEscrowInvoiceFromOverviewNotReceipt,
  );
});
