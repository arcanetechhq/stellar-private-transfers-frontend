import type { InvoicePayGate } from "./invoice-pay-gate";
import type {
  PayeeAccountLookup,
  PayInvoiceOutcome,
} from "./pay-invoice-from-private-balance";
import { classifyInvoicePaySubmitFailure } from "./classify-invoice-pay-submit-failure";

export type PayeePrivateAddressLookup = (input: {
  payeeAccountAddress: string;
  payerAccountAddress: string;
}) => Promise<string>;

export type PublicDepositSubmit = (input: {
  payeePrivateAddress: string;
  payerAccountAddress: string;
  assetId: string;
  tokenContractRaw: string;
  amountDisplay: number;
}) => Promise<{ txId: string }>;

export async function payInvoiceFromPublicBalance(input: {
  gate: InvoicePayGate;
  invoiceId: string;
  payerAccountAddress: string;
  assetId: string;
  assetTokenContract: string;
  amountDisplay: number;
  fetchPayeeAccount: PayeeAccountLookup;
  resolvePayeePrivateAddress: PayeePrivateAddressLookup;
  submitPublicDeposit: PublicDepositSubmit;
}): Promise<PayInvoiceOutcome> {
  if (!input.gate.canPay || input.gate.source !== "public") {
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
  let payeePrivateAddress: string;
  try {
    payeePrivateAddress = await input.resolvePayeePrivateAddress({
      payeeAccountAddress,
      payerAccountAddress: input.payerAccountAddress,
    });
  } catch {
    return { kind: "not_built" };
  }
  try {
    const { txId } = await input.submitPublicDeposit({
      payeePrivateAddress,
      payerAccountAddress: input.payerAccountAddress,
      assetId: input.assetId,
      tokenContractRaw: input.assetTokenContract,
      amountDisplay: input.amountDisplay,
    });
    return { kind: "success", txId };
  } catch (error) {
    return classifyInvoicePaySubmitFailure(error);
  }
}
