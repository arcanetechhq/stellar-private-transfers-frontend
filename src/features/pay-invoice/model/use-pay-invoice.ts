import { useState } from "react";
import type { InvoiceStatus, KnownInvoice } from "@/entities/invoice";
import { useWalletPrivateAddress } from "@/entities/private-address";
import { selectWalletPublicKey } from "@/entities/wallet";
import { stroopsToAmountInputString } from "@/shared/lib/stellar/stroops";
import { useAppSelector } from "@/store";
import { type PaymentSenders, startInvoicePayment } from "../lib/start-invoice-payment";
import type { InvoicePayGate, InvoicePaySource } from "./invoice-pay-gate";
import { payButtonLabel, payFailureMessage } from "./invoice-pay-labels";
import type { PayFailure } from "./pay-failure";
import type { SentPayment, UnsettledPayment } from "./payment-records";
import type { SelectedPayAsset } from "./selected-public-pay-asset";
import {
  useSelectedPrivatePayAsset,
  useSelectedPublicPayAsset,
} from "./use-invoice-pay-assets";
import { useInvoicePayGate } from "./use-invoice-pay-gate";
import { usePayeeRegistration } from "./use-payee-registration";
import { usePaySource } from "./use-pay-source";
import { useSentPayment } from "./use-sent-payment";
import {
  type UnsettledPaymentState,
  useUnsettledPayment,
  useUnsettledResult,
} from "./use-unsettled-payment";

export type PayInvoiceModel = {
  gate: InvoicePayGate;
  feeDisplay: string;
  totalDisplay: string;
  isPaying: boolean;
  isBusy: boolean;
  buttonLabel: string;
  canPay: boolean;
  errorMessage: string | undefined;
  selectedSource: InvoicePaySource;
  selectSource: (source: InvoicePaySource) => void;
  isPayeeUnregistered: boolean;
  isConfirmedByServer: boolean;
  sent: SentPayment | undefined;
  unsettled: UnsettledPaymentState | undefined;
  payAgain: () => void;
  retryCollectLink: () => Promise<void>;
  pay: () => Promise<void>;
  balanceDisplay: string;
  isBalanceReady: boolean;
};

type InvoiceInput = {
  invoiceId: string;
  invoice: KnownInvoice;
  senders: PaymentSenders;
  refresh: () => Promise<void>;
};

function usePayAsset(input: {
  invoiceAsset: string;
  source: InvoicePaySource;
  privateAddress: string;
}): { asset: SelectedPayAsset | undefined; balancesReady: boolean } {
  const privateAsset = useSelectedPrivatePayAsset({
    senderPrivateAddress: input.privateAddress,
    invoiceAsset: input.invoiceAsset,
  });
  const publicPay = useSelectedPublicPayAsset({
    invoiceAsset: input.invoiceAsset,
  });
  return input.source === "public"
    ? publicPay
    : { asset: privateAsset, balancesReady: true };
}

function usePaymentStart(
  input: InvoiceInput & {
    gate: InvoicePayGate;
    asset: SelectedPayAsset | undefined;
    fee: bigint | undefined;
    onSent: (sent: SentPayment) => void;
    onUnsettled: (payment: UnsettledPayment) => void;
    onNotSent: () => void;
    onFeeChanged: () => void;
  },
): {
  isPaying: boolean;
  failure: PayFailure | undefined;
  clearFailure: () => void;
  pay: () => Promise<void>;
} {
  const payerAccountAddress = useAppSelector(selectWalletPublicKey)?.trim();
  const wallet = useWalletPrivateAddress();
  const [isPaying, setIsPaying] = useState(false);
  const [failure, setFailure] = useState<PayFailure | undefined>();

  async function pay(): Promise<void> {
    const { gate, asset, fee } = input;
    if (isPaying || !gate.canPay || !asset || fee === undefined) {
      return;
    }
    setFailure(undefined);
    setIsPaying(true);
    const failed = await startInvoicePayment({
      senders: input.senders,
      invoiceId: input.invoiceId,
      invoice: input.invoice,
      source: gate.source,
      asset,
      fee,
      payerAccountAddress: payerAccountAddress ?? "",
      preparePayerKeys: async () => {
        const privateAddress = await wallet.ensureWalletPrivateAddress();
        await wallet.ensureWalletScalar();
        return privateAddress;
      },
      onSent: input.onSent,
      onUnsettled: input.onUnsettled,
      onNotSent: input.onNotSent,
    });
    if (failed === "feeChanged") {
      input.onFeeChanged();
    }
    await input.refresh();
    setFailure(failed);
    setIsPaying(false);
  }

  return {
    isPaying,
    failure,
    clearFailure: () => {
      setFailure(undefined);
    },
    pay,
  };
}

function payButton(input: {
  gate: InvoicePayGate;
  isPaying: boolean;
  failure: PayFailure | undefined;
  status: InvoiceStatus;
}): Pick<
  PayInvoiceModel,
  "buttonLabel" | "canPay" | "errorMessage" | "isBusy"
> {
  const { gate, isPaying, failure, status } = input;
  const isBusy = isPaying || status !== "free";
  return {
    isBusy,
    buttonLabel: payButtonLabel({ gate, isPaying, status }),
    canPay: gate.canPay && !isBusy,
    errorMessage:
      failure && status === "free" ? payFailureMessage(failure) : undefined,
  };
}

export function usePayInvoice(input: InvoiceInput): PayInvoiceModel {
  const { invoiceId, invoice } = input;
  const wallet = useWalletPrivateAddress();
  const hasPrivateAddress =
    wallet.registryStatus === "active" && Boolean(wallet.privateAddressStpl1);
  const { selectedSource, selectSource } = usePaySource(hasPrivateAddress);
  const [quoteAttempt, setQuoteAttempt] = useState(0);
  const { asset, balancesReady } = usePayAsset({
    invoiceAsset: invoice.asset,
    source: selectedSource,
    privateAddress: wallet.privateAddressStpl1,
  });
  const { gate, feeStroops, feeDisplay, totalDisplay } = useInvoicePayGate({
    amount: invoice.amount,
    invoiceAsset: invoice.asset,
    hasPrivateAddress,
    selectedSource,
    selectedAsset: asset,
    balancesReady,
    quoteAttempt,
  });
  const registration = usePayeeRegistration(invoice.accountAddress);
  const { sent, rememberSent, completeSent, retryCollectLink } = useSentPayment(
    { invoiceId, payeeAccountAddress: invoice.accountAddress },
  );
  const { unsettled, rememberUnsettled, forgetUnsettled } =
    useUnsettledPayment(invoiceId);
  const { isPaying, failure, clearFailure, pay } = usePaymentStart({
    ...input,
    gate,
    asset,
    fee: feeStroops,
    onSent: rememberSent,
    onUnsettled: rememberUnsettled,
    onNotSent: forgetUnsettled,
    onFeeChanged: () => {
      setQuoteAttempt((attempt) => attempt + 1);
    },
  });
  const unsettledState = useUnsettledResult({
    payment: isPaying || sent ? undefined : unsettled,
    onSent: completeSent,
    onNotSent: forgetUnsettled,
  });
  const source = gate.source === "none" ? selectedSource : gate.source;
  const isPayeeUnregistered = registration === "unregistered";
  return {
    ...payButton({ gate, isPaying, failure, status: invoice.status }),
    gate,
    feeDisplay,
    totalDisplay,
    isPaying,
    selectedSource: source,
    selectSource: (next) => {
      clearFailure();
      selectSource(next);
    },
    isPayeeUnregistered,
    isConfirmedByServer:
      invoice.acceptsPayments && source === "private" && !isPayeeUnregistered,
    sent,
    unsettled: unsettledState,
    payAgain: forgetUnsettled,
    retryCollectLink,
    pay,
    balanceDisplay: asset
      ? stroopsToAmountInputString(asset.balanceStroops)
      : "",
    isBalanceReady: balancesReady && Boolean(asset),
  };
}
