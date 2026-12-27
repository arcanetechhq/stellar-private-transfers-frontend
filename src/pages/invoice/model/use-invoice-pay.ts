import { useWalletPrivateAddress } from "@/features/register-private-address";
import { i18n } from "@/shared/config/i18n-instance";
import type { InvoiceRead } from "@/shared/lib/invoice/invoice-api";
import { stroopsToAmountInputString } from "@/shared/lib/stellar/stroops";
import { ordinaryUnregisteredNotice } from "@/shared/lib/transfer/ordinary-unregistered-notice";
import type { AddressRevealChoice } from "./address-reveal-choice";
import type { InvoicePayGate, InvoicePaySource } from "./invoice-pay-gate";
import type { InvoicePayLock } from "./invoice-pay-lock";
import type { InvoicePayerPaymentsView } from "./invoice-outgoing-payments";
import {
  useSelectedPrivatePayAsset,
  useSelectedPublicPayAsset,
} from "./use-invoice-pay-assets";
import { payButtonLabelFor } from "./invoice-pay-labels";
import { useInvoicePayGate } from "./use-invoice-pay-gate";
import { useInvoicePayeeRegistryStatus } from "./use-invoice-payee-registry-status";
import {
  useInvoicePayOnPay,
  useInvoicePaySession,
  useInvoicePayerPayments,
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
  reveal: AddressRevealChoice;
  onRevealChange: (on: boolean) => void;
  addressRevealLabel: string;
  payerPayments: InvoicePayerPaymentsView;
  unregisteredNotice?: { title: string; description: string };
  onPay: () => Promise<void>;
  balanceDisplay: string;
  balanceReady: boolean;
  balanceLabel: string;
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
  const publicPay = useSelectedPublicPayAsset({
    invoiceAsset: input.invoiceAsset,
  });
  if (input.selectedSource === "public") {
    return {
      asset: publicPay.asset,
      balancesReady: publicPay.balancesReady,
    };
  }
  return { asset: privateAsset, balancesReady: true };
}

export function useInvoicePay(input: {
  invoiceId: string;
  invoice: KnownInvoice;
}): InvoicePayModel {
  const wallet = useWalletPrivateAddress();
  const hasPrivateAddress = usePayerHasPrivateAddress();
  const session = useInvoicePaySession({
    hasPrivateAddress,
    invoiceId: input.invoiceId,
    addressReveal: input.invoice.addressReveal,
  });
  const selectedPay = useInvoiceSelectedAsset({
    invoiceAsset: input.invoice.asset,
    selectedSource: session.selectedSource,
    senderPrivateAddress: wallet.privateAddressStpl1,
  });
  const selectedAsset = selectedPay.asset;
  const { gate, feeDisplay } = useInvoicePayGate({
    amount: input.invoice.amount,
    invoiceAsset: input.invoice.asset,
    hasPrivateAddress,
    selectedSource: session.selectedSource,
    selectedAsset,
    balancesReady: selectedPay.balancesReady,
  });
  const payerPayments = useInvoicePayerPayments({
    invoiceId: input.invoiceId,
    paymentsEpoch: session.paymentsEpoch,
  });
  const payeeRegistryStatus = useInvoicePayeeRegistryStatus({
    invoiceId: input.invoiceId,
  });
  const onPay = useInvoicePayOnPay({
    invoiceId: input.invoiceId,
    invoice: { amount: input.invoice.amount, asset: input.invoice.asset },
    gate,
    lock: session.lock,
    selectedAsset,
    reveal: session.reveal,
    setLock: session.setLock,
    setErrorMessage: session.setErrorMessage,
    setReveal: session.setReveal,
    setPaymentsEpoch: session.setPaymentsEpoch,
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
    reveal: session.reveal,
    onRevealChange: session.onRevealChange,
    addressRevealLabel: i18n.t("addressReveal", { ns: "invoice" }),
    payerPayments,
    unregisteredNotice:
      payeeRegistryStatus === "unregistered"
        ? ordinaryUnregisteredNotice()
        : undefined,
    onPay,
    balanceDisplay: selectedAsset
      ? stroopsToAmountInputString(selectedAsset.balanceStroops)
      : "",
    balanceReady: selectedPay.balancesReady && Boolean(selectedAsset),
    balanceLabel: i18n.t(
      session.selectedSource === "public" ? "publicBalance" : "privateBalance",
      { ns: "paymentLinks" },
    ),
  };
}
