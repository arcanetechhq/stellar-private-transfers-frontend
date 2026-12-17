import { useAppSelector } from "@/store";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useWalletPrivateAddress } from "@/features/register-private-address";
import { amountInputToStroops } from "@/shared/lib/stellar/stroops.js";
import { ZERO_STROOPS } from "@/shared/lib/privacy-sdk/constants.js";
import type { InvoiceRead } from "@/shared/lib/invoice/invoice-api";
import type { AddressRevealChoice } from "./address-reveal-choice";
import { computeInvoicePayGate } from "./compute-invoice-pay-gate";
import type { InvoicePayGate } from "./invoice-pay-gate";
import { payButtonLabelFor } from "./invoice-pay-labels";
import type { InvoicePayLock } from "./invoice-pay-lock";
import type { InvoicePayerPaymentsView } from "./invoice-outgoing-payments";
import { useInvoicePayAttempt } from "./use-invoice-pay-attempt";
import { useQuotedTransferFee } from "./use-quoted-fee-for-invoice";
import { useSelectedPayAsset } from "./use-selected-pay-asset";

export type InvoicePayModel = {
  gate: InvoicePayGate;
  feeDisplay: string;
  lock: InvoicePayLock;
  payButtonLabel: string;
  payButtonDisabled: boolean;
  errorMessage: string | undefined;
  reveal: AddressRevealChoice;
  onRevealChange: (on: boolean) => void;
  payerPayments: InvoicePayerPaymentsView;
  onPay: () => Promise<void>;
};

type KnownInvoice = Extract<InvoiceRead, { known: true }>;

export function useInvoicePay(input: {
  invoiceId: string;
  invoice: KnownInvoice;
}): InvoicePayModel {
  const walletPublicKey = useAppSelector(selectWalletPublicKey);
  const wallet = useWalletPrivateAddress();
  const selectedAsset = useSelectedPayAsset({
    senderPrivateAddress: wallet.privateAddressStpl1,
    invoiceAsset: input.invoice.asset,
  });
  const { feeStroops, feeDisplay } = useQuotedTransferFee({
    amount: input.invoice.amount,
    feeAsset: selectedAsset?.clientContract,
    decimals: selectedAsset?.decimals,
    ticker: selectedAsset?.assetId?.toUpperCase() ?? "",
  });
  const gate = computeInvoicePayGate({
    walletConnected: Boolean(walletPublicKey?.trim()),
    registryActive: wallet.registryStatus === "active",
    privateAddressStpl1: wallet.privateAddressStpl1,
    selectedAsset,
    amountStroops: amountInputToStroops(input.invoice.amount) ?? ZERO_STROOPS,
    feeStroops,
  });
  const attempt = useInvoicePayAttempt({
    invoiceId: input.invoiceId,
    invoice: input.invoice,
    gate,
    selectedAsset,
  });
  return {
    gate,
    feeDisplay,
    lock: attempt.lock,
    payButtonLabel: payButtonLabelFor(gate, attempt.lock),
    payButtonDisabled: attempt.lock === "locked" || !gate.canPay,
    errorMessage: attempt.errorMessage,
    reveal: attempt.reveal,
    onRevealChange: attempt.onRevealChange,
    payerPayments: attempt.payerPayments,
    onPay: attempt.onPay,
  };
}
