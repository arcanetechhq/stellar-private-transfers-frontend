import { useWalletPrivateAddress } from "@/features/register-private-address";
import type { InvoiceRead } from "@/shared/lib/invoice/invoice-api";
import type { InvoicePayGate, InvoicePaySource } from "./invoice-pay-gate";
import type { InvoicePayLock } from "./invoice-pay-lock";
import {
  useSelectedPrivatePayAsset,
  useSelectedPublicPayAsset,
} from "./use-invoice-pay-assets";
import { payButtonLabelFor } from "./invoice-pay-labels";
import { useInvoicePayGate } from "./use-invoice-pay-gate";
import {
  useInvoicePayOnPay,
  useInvoicePaySession,
} from "./use-invoice-pay-session";

export type InvoicePayModel = {
  gate: InvoicePayGate;
  feeDisplay: string;
  lock: InvoicePayLock;
  payButtonLabel: string;
  payButtonDisabled: boolean;
  errorMessage: string | undefined;
  selectedSource: InvoicePaySource;
  onSelectSource: (source: InvoicePaySource) => void;
  onPay: () => Promise<void>;
};

type KnownInvoice = Extract<InvoiceRead, { known: true }>;

function usePayerHasPrivateAddress(): boolean {
  const wallet = useWalletPrivateAddress();
  return (
    wallet.registryStatus === "active" && Boolean(wallet.privateAddressStpl1)
  );
}

function useInvoiceSelectedAsset(input: {
  invoiceAsset: string;
  selectedSource: InvoicePaySource;
  senderPrivateAddress: string;
}) {
  const privateAsset = useSelectedPrivatePayAsset({
    senderPrivateAddress: input.senderPrivateAddress,
    invoiceAsset: input.invoiceAsset,
  });
  const publicAsset = useSelectedPublicPayAsset({
    invoiceAsset: input.invoiceAsset,
  });
  return input.selectedSource === "public" ? publicAsset : privateAsset;
}

export function useInvoicePay(input: {
  invoiceId: string;
  invoice: KnownInvoice;
}): InvoicePayModel {
  const wallet = useWalletPrivateAddress();
  const hasPrivateAddress = usePayerHasPrivateAddress();
  const session = useInvoicePaySession(hasPrivateAddress);
  const selectedAsset = useInvoiceSelectedAsset({
    invoiceAsset: input.invoice.asset,
    selectedSource: session.selectedSource,
    senderPrivateAddress: wallet.privateAddressStpl1,
  });
  const { gate, feeDisplay } = useInvoicePayGate({
    amount: input.invoice.amount,
    hasPrivateAddress,
    selectedSource: session.selectedSource,
    selectedAsset,
  });
  const onPay = useInvoicePayOnPay({
    invoiceId: input.invoiceId,
    amount: input.invoice.amount,
    gate,
    lock: session.lock,
    selectedAsset,
    setLock: session.setLock,
    setErrorMessage: session.setErrorMessage,
  });
  return {
    gate,
    feeDisplay,
    lock: session.lock,
    payButtonLabel: payButtonLabelFor(gate, session.lock),
    payButtonDisabled: session.lock === "locked" || !gate.canPay,
    errorMessage: session.errorMessage,
    selectedSource:
      gate.source === "none" ? session.selectedSource : gate.source,
    onSelectSource: session.onSelectSource,
    onPay,
  };
}
