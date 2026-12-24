import type { InvoicePayGate } from "./invoice-pay-gate";
import { classifyInvoicePaySubmitFailure } from "./classify-invoice-pay-submit-failure";

export type PayeeAccountLookup = (input: {
  invoiceId: string;
  payerAccountAddress: string;
}) => Promise<string>;

export type OrdinaryTransferSubmit = (input: {
  recipientAccountAddress: string;
  assetId: string;
  tokenContractRaw: string;
  amountDisplay: number;
}) => Promise<{ txId: string }>;

export type PayInvoiceOutcome =
  | { kind: "success"; txId: string }
  | { kind: "blocked" }
  | { kind: "not_built" }
  | { kind: "wallet_rejected" }
  | { kind: "network_rejected" };

export async function payInvoiceFromPrivateBalance(input: {
  gate: InvoicePayGate;
  invoiceId: string;
  payerAccountAddress: string;
  assetId: string;
  assetTokenContract: string;
  amountDisplay: number;
  fetchPayeeAccount: PayeeAccountLookup;
  submitOrdinaryTransfer: OrdinaryTransferSubmit;
}): Promise<PayInvoiceOutcome> {
  if (!input.gate.canPay || input.gate.source !== "private") {
    return { kind: "blocked" };
  }
  let payeeAccountAddress: string;
  try {
    payeeAccountAddress = await input.fetchPayeeAccount({
      invoiceId: input.invoiceId,
      payerAccountAddress: input.payerAccountAddress,
    });
  } catch {
    return { kind: "not_built" };
  }
  try {
    const { txId } = await input.submitOrdinaryTransfer({
      recipientAccountAddress: payeeAccountAddress,
      assetId: input.assetId,
      tokenContractRaw: input.assetTokenContract,
      amountDisplay: input.amountDisplay,
    });
    return { kind: "success", txId };
  } catch (error) {
    return classifyInvoicePaySubmitFailure(error);
  }
}
