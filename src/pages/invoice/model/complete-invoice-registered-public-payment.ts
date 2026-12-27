import type { OutgoingRecordStore } from "@/shared/lib/payment-link/outgoing-record";
import type { SealedPrivateNote } from "@/shared/lib/payment-link/sealed-private-note";
import {
  freezeAddressRevealChoice,
  revealedAccountAddressForNote,
  type AddressRevealChoice,
} from "./address-reveal-choice";
import type { CompleteInvoicePrivatePaymentOutcome } from "./complete-invoice-private-payment";
import {
  createInvoicePaymentLinkAfterOrdinaryTransfer,
  presentInvoicePaymentLink,
} from "./create-invoice-payment-link";
import type { InvoiceOutgoingPaymentsStore } from "./invoice-outgoing-payments";
import type { InvoicePayGate } from "./invoice-pay-gate";
import { newInvoicePaymentLinkId } from "./new-invoice-payment-link-id";
import type { PayeeAccountLookup } from "./pay-invoice-from-private-balance";
import {
  payInvoiceFromPublicBalance,
  type PublicDepositSubmit,
} from "./pay-invoice-from-public-balance";

type CreatePaymentLink = (
  note: SealedPrivateNote & {
    accountAddress: string;
    linkId: string;
    invoiceId: string;
    revealedAccountAddress?: string;
    asset: string;
    amount: string;
  },
) => Promise<{ linkId: string }>;

type RegisteredPublicPaymentInput = {
  gate: InvoicePayGate;
  invoiceId: string;
  payerAccountAddress: string;
  assetId: string;
  assetTokenContract: string;
  amountDisplay: number;
  amount: string;
  asset: string;
  appOrigin: string;
  reveal: AddressRevealChoice;
  fetchPayeeAccount: PayeeAccountLookup;
  resolvePayeePrivateAddress: (input: {
    payeeAccountAddress: string;
    payerAccountAddress: string;
  }) => Promise<string>;
  submitPublicDeposit: PublicDepositSubmit &
    ((input: {
      payeePrivateAddress: string;
      payerAccountAddress: string;
      assetId: string;
      tokenContractRaw: string;
      amountDisplay: number;
    }) => Promise<{ txId: string; recipientCommitment?: string }>);
  readSealedPrivateNote: (input: {
    txId: string;
    recipientCommitment: string;
  }) => Promise<SealedPrivateNote>;
  createPaymentLink: CreatePaymentLink;
  outgoingRecords: OutgoingRecordStore;
  invoiceOutgoing: InvoiceOutgoingPaymentsStore;
  newLinkId?: () => string;
};

async function depositRegisteredPublicInvoice(input: RegisteredPublicPaymentInput): Promise<
  | { kind: "failed"; outcome: CompleteInvoicePrivatePaymentOutcome }
  | {
      kind: "paid";
      txId: string;
      recipientCommitment: string;
      payeeAccountAddress: string;
    }
> {
  let txId = "";
  let recipientCommitment = "";
  let payeeAccountAddress = "";
  const paid = await payInvoiceFromPublicBalance({
    gate: input.gate,
    invoiceId: input.invoiceId,
    payerAccountAddress: input.payerAccountAddress,
    assetId: input.assetId,
    assetTokenContract: input.assetTokenContract,
    amountDisplay: input.amountDisplay,
    fetchPayeeAccount: async (arguments_) => {
      payeeAccountAddress = await input.fetchPayeeAccount(arguments_);
      return payeeAccountAddress;
    },
    resolvePayeePrivateAddress: input.resolvePayeePrivateAddress,
    submitPublicDeposit: async (arguments_) => {
      const submitted = await input.submitPublicDeposit(arguments_);
      txId = submitted.txId;
      recipientCommitment =
        ("recipientCommitment" in submitted
          ? submitted.recipientCommitment
          : undefined
        )?.trim() ?? "";
      return { txId: submitted.txId };
    },
  });
  if (paid.kind !== "success" || !txId || !payeeAccountAddress) {
    return {
      kind: "failed",
      outcome: paid.kind === "success" ? { kind: "not_built" } : paid,
    };
  }
  return { kind: "paid", txId, recipientCommitment, payeeAccountAddress };
}

async function presentRegisteredPublicPaymentLink(input: {
  payment: RegisteredPublicPaymentInput;
  txId: string;
  recipientCommitment: string;
  payeeAccountAddress: string;
}): Promise<CompleteInvoicePrivatePaymentOutcome> {
  const commitmentLinkId = input.recipientCommitment
    .trim()
    .toLowerCase()
    .replace(/^0x/u, "");
  const paymentLinkId =
    input.payment.newLinkId?.() ??
    (commitmentLinkId || newInvoicePaymentLinkId());
  const revealedAccountAddress = revealedAccountAddressForNote({
    reveal: input.payment.reveal,
    payerAccountAddress: input.payment.payerAccountAddress,
  });
  const userData = {
    invoiceId: input.payment.invoiceId,
    paymentLinkId,
    ...(revealedAccountAddress ? { revealedAccountAddress } : {}),
  };
  const presented = await presentInvoicePaymentLink({
    create: async () => {
      const sealed = await input.payment.readSealedPrivateNote({
        txId: input.txId,
        recipientCommitment: commitmentLinkId || input.recipientCommitment,
      });
      return createInvoicePaymentLinkAfterOrdinaryTransfer({
        invoiceId: input.payment.invoiceId,
        payeeAccountAddress: input.payeeAccountAddress,
        amount: input.payment.amount,
        asset: input.payment.asset,
        appOrigin: input.payment.appOrigin,
        nullifier: "",
        userData,
        sealedNote: sealed,
        transactionId: input.txId,
        createPaymentLink: input.payment.createPaymentLink,
        outgoingRecords: input.payment.outgoingRecords,
        invoiceOutgoing: input.payment.invoiceOutgoing,
      });
    },
  });
  return {
    kind: "link_presented",
    paymentLinkUrl: presented.paymentLinkUrl,
    linkId: presented.linkId,
    reveal: freezeAddressRevealChoice(input.payment.reveal),
    nextReveal: freezeAddressRevealChoice(input.payment.reveal),
  };
}

export async function completeInvoiceRegisteredPublicPayment(
  input: RegisteredPublicPaymentInput,
): Promise<CompleteInvoicePrivatePaymentOutcome> {
  const deposited = await depositRegisteredPublicInvoice(input);
  if (deposited.kind === "failed") {
    return deposited.outcome;
  }
  return presentRegisteredPublicPaymentLink({
    payment: input,
    txId: deposited.txId,
    recipientCommitment: deposited.recipientCommitment,
    payeeAccountAddress: deposited.payeeAccountAddress,
  });
}
