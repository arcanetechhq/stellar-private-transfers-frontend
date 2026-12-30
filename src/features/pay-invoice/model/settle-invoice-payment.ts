import { invoicePaymentConsentMessage } from "@/entities/invoice";
import type { KnownInvoice } from "@/entities/invoice";
import { type PayFailure, payFailure } from "./pay-failure";

const SUBMISSION_KIND = "invoice";

type PaymentConsent = {
  operationId: string;
  accountAddress: string;
  amount: string;
  amountSalt: string;
  fee: string;
  time: string;
  signature: string;
};

export type InvoiceSubmission = {
  context: { kind: string; reference: string };
  beforeSubmit: (commitment: string) => Promise<void>;
};

export type SettlementPorts = {
  newOperationId: () => string;
  now: () => Date;
  sign: (message: string) => Promise<string>;
  remember: (operationId: string) => void;
  reserve: (consent: PaymentConsent) => Promise<void>;
  bind: (input: { operationId: string; commitment: string }) => Promise<void>;
  release: (operationId: string) => Promise<void>;
  submit: (submission: InvoiceSubmission) => Promise<void>;
};

type SettlementInput = {
  invoiceId: string;
  invoice: Pick<KnownInvoice, "asset" | "amount" | "addressReveal">;
  amountSalt: string;
  accountAddress: string;
  fee: bigint;
  ports: SettlementPorts;
};

async function signedConsent(input: SettlementInput): Promise<PaymentConsent> {
  const { ports, invoiceId, invoice, amountSalt, accountAddress } = input;
  const { amount } = invoice;
  const operationId = ports.newOperationId();
  const fee = input.fee.toString();
  const time = ports.now().toISOString();
  const signature = await ports.sign(
    invoicePaymentConsentMessage({
      invoiceId,
      invoice,
      operationId,
      accountAddress,
      fee,
      time,
    }),
  );
  return {
    operationId,
    accountAddress,
    amount,
    amountSalt,
    fee,
    time,
    signature,
  };
}

async function submitBound(
  ports: SettlementPorts,
  operationId: string,
): Promise<void> {
  let refusal: unknown;
  try {
    await ports.submit({
      context: { kind: SUBMISSION_KIND, reference: operationId },
      beforeSubmit: async (commitment) => {
        try {
          await ports.bind({ operationId, commitment });
        } catch (error) {
          refusal = error;
          throw error;
        }
      },
    });
  } catch (error) {
    throw refusal ?? error;
  }
}

// NOTE: After a failure the client only asks for a release. The server refuses it when the payment is already on its way, so the page must show the state the server returns.
export async function settleInvoicePayment(
  input: SettlementInput,
): Promise<PayFailure | undefined> {
  const { ports } = input;
  let consent: PaymentConsent;
  try {
    consent = await signedConsent(input);
  } catch {
    return "walletRejected";
  }
  try {
    await ports.reserve(consent);
    ports.remember(consent.operationId);
    await submitBound(ports, consent.operationId);
    return undefined;
  } catch (error) {
    await ports.release(consent.operationId).catch(() => {});
    return payFailure(error);
  }
}
