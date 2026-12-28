import { invoiceSellerSignatureHolds, type KnownInvoice } from "@/entities/invoice";
import { getPrivacySdkClientOrThrow } from "@/shared/lib/privacy-sdk/transact-context.js";
import {
  amountInputToStroops,
  displayAmountToStroops,
} from "@/shared/lib/stellar/stroops";
import type { InvoicePaySource } from "../model/invoice-pay-gate";
import { type PayFailure, payFailure } from "../model/pay-failure";
import type {
  SentPayment,
  UnsettledPayment,
} from "../model/payment-records";
import type { SelectedPayAsset } from "../model/selected-public-pay-asset";
import {
  type SendingPorts,
  sendInvoicePayment,
} from "../model/send-invoice-payment";
import {
  type InvoiceSubmission,
  settleInvoicePayment,
} from "../model/settle-invoice-payment";
import { createCollectLink } from "./create-collect-link";
import { resolvePayeeDepositTarget } from "./payee-deposit-target";
import { settlementPorts } from "./settlement-ports";

type PaymentSent = { txId: string; escrowNonce?: string };
type OnSubmitting = (payment: UnsettledPayment) => void;

export type PaymentSenders = {
  transfer: (payment: {
    senderPrivateAddress: string;
    recipientStellarAddress: string;
    assetId: string;
    tokenContractRaw: string;
    amountDisplay: number;
    submission?: InvoiceSubmission;
    onSubmitting?: OnSubmitting;
  }) => Promise<PaymentSent>;
  deposit: (payment: {
    payeePrivateAddress: string;
    payerAccountAddress: string;
    assetId: string;
    amountDisplay: number;
    onSubmitting: OnSubmitting;
  }) => Promise<PaymentSent>;
};

export type InvoicePaymentStart = {
  senders: PaymentSenders;
  invoiceId: string;
  invoice: KnownInvoice;
  source: InvoicePaySource;
  asset: SelectedPayAsset;
  fee: bigint;
  payerAccountAddress: string;
  preparePayerKeys: () => Promise<string>;
  onSent: (sent: SentPayment) => void;
  onUnsettled: (payment: UnsettledPayment) => void;
  onNotSent: () => void;
};

async function isSignedInvoice(invoice: KnownInvoice): Promise<boolean> {
  const { signature, time, expiresInDays } = invoice;
  if (!signature || !time || expiresInDays === undefined) {
    return !invoice.acceptsPayments;
  }
  return invoiceSellerSignatureHolds({
    ...invoice,
    signature,
    time,
    expiresInDays,
  });
}

// NOTE: The transfer code takes the amount as a floating point number. A long amount could lose digits there and pay a wrong sum.
function isExactAmount(amount: string): boolean {
  return amountInputToStroops(amount) === displayAmountToStroops(Number(amount));
}

async function isPayeeRegistered(input: InvoicePaymentStart): Promise<boolean> {
  const { status } = await getPrivacySdkClientOrThrow().checkRegistrationStatus({
    address: input.invoice.accountAddress,
    walletPublicKey: input.payerAccountAddress,
  });
  return status === "registered";
}

function privateTransfer(input: InvoicePaymentStart, senderAddress: string) {
  return (payment: {
    submission?: InvoiceSubmission;
    onSubmitting?: OnSubmitting;
  }) =>
    input.senders.transfer({
      senderPrivateAddress: senderAddress,
      recipientStellarAddress: input.invoice.accountAddress,
      assetId: input.asset.assetId,
      tokenContractRaw: input.asset.clientContract ?? "",
      amountDisplay: Number(input.invoice.amount),
      ...payment,
    });
}

async function publicDeposit(
  input: InvoicePaymentStart,
  onSubmitting: OnSubmitting,
): Promise<PaymentSent> {
  const target = await resolvePayeeDepositTarget({
    payeeAccountAddress: input.invoice.accountAddress,
    payerAccountAddress: input.payerAccountAddress,
  });
  const escrow = target.escrowNonce ? { escrowNonce: target.escrowNonce } : {};
  const { txId } = await input.senders.deposit({
    payeePrivateAddress: target.payeePrivateAddress,
    payerAccountAddress: input.payerAccountAddress,
    assetId: input.asset.assetId,
    amountDisplay: Number(input.invoice.amount),
    onSubmitting: (payment) => {
      onSubmitting({ ...payment, ...escrow });
    },
  });
  return { txId, ...escrow };
}

function send(
  input: InvoicePaymentStart,
  submit: SendingPorts["submit"],
): Promise<PayFailure | undefined> {
  return sendInvoicePayment({
    submit,
    createCollectLink: (note) =>
      createCollectLink({
        payeeAccountAddress: input.invoice.accountAddress,
        ...note,
      }),
    remember: input.onSent,
    rememberUnsettled: input.onUnsettled,
    forgetUnsettled: input.onNotSent,
  });
}

async function payFromPrivateBalance(
  input: InvoicePaymentStart,
): Promise<PayFailure | undefined> {
  const canBeConfirmed =
    input.invoice.acceptsPayments && (await isPayeeRegistered(input));
  const transfer = privateTransfer(input, await input.preparePayerKeys());
  if (!canBeConfirmed) {
    return send(input, (onSubmitting) =>
      transfer({
        onSubmitting: ({ walletPublicKey, operationId, escrowNonce }) => {
          onSubmitting({
            walletPublicKey,
            operationId,
            ...(escrowNonce ? { escrowNonce } : {}),
          });
        },
      }),
    );
  }
  return settleInvoicePayment({
    invoiceId: input.invoiceId,
    invoice: input.invoice,
    accountAddress: input.payerAccountAddress,
    fee: input.fee,
    ports: settlementPorts({
      invoiceId: input.invoiceId,
      accountAddress: input.payerAccountAddress,
      submit: async (submission) => {
        await transfer({ submission });
      },
    }),
  });
}

export async function startInvoicePayment(
  input: InvoicePaymentStart,
): Promise<PayFailure | undefined> {
  try {
    if (!(await isSignedInvoice(input.invoice))) {
      return "invalidInvoice";
    }
    if (!isExactAmount(input.invoice.amount)) {
      return "notBuilt";
    }
    return input.source === "public"
      ? await send(input, (onSubmitting) => publicDeposit(input, onSubmitting))
      : await payFromPrivateBalance(input);
  } catch (error) {
    return payFailure(error);
  }
}
