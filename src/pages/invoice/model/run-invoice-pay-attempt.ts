import type { AppDispatch } from "@/store";
import { submitConfidentialTransferThunk } from "@/pages/create-transfer/model/confidential-transfer-thunks";
import { fetchPayeeAccountForInvoice } from "../lib/fetch-payee-account";
import type { InvoicePayGate } from "./invoice-pay-gate";
import {
  payInvoiceFromPrivateBalance,
  type OrdinaryTransferSubmit,
  type PayeeAccountLookup,
  type PayInvoiceOutcome,
} from "./pay-invoice-from-private-balance";
import { payInvoiceFromPublicBalance } from "./pay-invoice-from-public-balance";
import {
  resolvePayeePrivateAddressForInvoice,
  submitInvoicePublicDeposit,
} from "./run-invoice-public-deposit";
import type { SelectedPayAsset } from "./use-invoice-pay-assets";

const fetchPayeeAccountLookup: PayeeAccountLookup = ({
  invoiceId,
  payerAccountAddress,
}) =>
  fetchPayeeAccountForInvoice({
    invoiceId,
    payerAccountAddress,
    now: () => new Date(),
  });

export function buildOrdinaryTransferSubmit(input: {
  dispatch: AppDispatch;
  ensureWalletPrivateAddress: () => Promise<string>;
  ensureWalletScalar: () => Promise<string>;
}): OrdinaryTransferSubmit {
  return async (arguments_) => {
    const stpl1 = await input.ensureWalletPrivateAddress();
    await input.ensureWalletScalar();
    return input
      .dispatch(
        submitConfidentialTransferThunk({
          senderPrivateAddress: stpl1,
          recipientStellarAddress: arguments_.recipientAccountAddress,
          assetId: arguments_.assetId,
          tokenContractRaw: arguments_.tokenContractRaw,
          amountDisplay: arguments_.amountDisplay,
        }),
      )
      .unwrap();
  };
}

export async function runPrivateInvoicePayAttempt(context: {
  gate: InvoicePayGate;
  invoiceId: string;
  payerAccountAddress: string;
  selectedAsset: SelectedPayAsset | undefined;
  amount: string;
  submitOrdinaryTransfer: OrdinaryTransferSubmit;
}): Promise<PayInvoiceOutcome> {
  return payInvoiceFromPrivateBalance({
    gate: context.gate,
    invoiceId: context.invoiceId,
    payerAccountAddress: context.payerAccountAddress,
    assetId: context.selectedAsset?.assetId ?? "",
    assetTokenContract: context.selectedAsset?.clientContract ?? "",
    amountDisplay: Number.parseFloat(context.amount),
    fetchPayeeAccount: fetchPayeeAccountLookup,
    submitOrdinaryTransfer: context.submitOrdinaryTransfer,
  });
}

export async function runPublicInvoicePayAttempt(context: {
  gate: InvoicePayGate;
  invoiceId: string;
  payerAccountAddress: string;
  selectedAsset: SelectedPayAsset | undefined;
  amount: string;
  dispatch: AppDispatch;
}): Promise<PayInvoiceOutcome> {
  return payInvoiceFromPublicBalance({
    gate: context.gate,
    invoiceId: context.invoiceId,
    payerAccountAddress: context.payerAccountAddress,
    assetId: context.selectedAsset?.assetId ?? "",
    assetTokenContract: context.selectedAsset?.clientContract ?? "",
    amountDisplay: Number.parseFloat(context.amount),
    fetchPayeeAccount: fetchPayeeAccountLookup,
    resolvePayeePrivateAddress: resolvePayeePrivateAddressForInvoice,
    submitPublicDeposit: (arguments_) =>
      submitInvoicePublicDeposit({
        dispatch: context.dispatch,
        payeePrivateAddress: arguments_.payeePrivateAddress,
        payerAccountAddress: arguments_.payerAccountAddress,
        assetId: arguments_.assetId,
        amountDisplay: arguments_.amountDisplay,
      }),
  });
}
