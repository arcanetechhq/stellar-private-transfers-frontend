import { useCallback, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useWalletPrivateAddress } from "@/features/register-private-address";
import type { InvoiceRead } from "@/shared/lib/invoice/invoice-api";
import {
  initialAddressRevealChoice,
  setAddressRevealOn,
  type AddressRevealChoice,
} from "./address-reveal-choice";
import { applyInvoicePayOutcome } from "./apply-invoice-pay-outcome";
import { buildInvoicePaySubmit } from "./build-invoice-pay-submit";
import type { InvoicePayGate } from "./invoice-pay-gate";
import {
  initialInvoicePayLock,
  invoicePayLockOnPress,
  type InvoicePayLock,
} from "./invoice-pay-lock";
import {
  invoicePayerPaymentsView,
  thisClientInvoiceOutgoingPayments,
  type InvoicePayerPaymentsView,
} from "./invoice-outgoing-payments";
import { runInvoicePrivatePayment } from "./run-invoice-private-payment";
import type { SelectedPayAsset } from "./use-selected-pay-asset";

type KnownInvoice = Extract<InvoiceRead, { known: true }>;

export function useInvoicePayAttempt(input: {
  invoiceId: string;
  invoice: KnownInvoice;
  gate: InvoicePayGate;
  selectedAsset: SelectedPayAsset | undefined;
}): {
  lock: InvoicePayLock;
  errorMessage: string | undefined;
  reveal: AddressRevealChoice;
  onRevealChange: (on: boolean) => void;
  payerPayments: InvoicePayerPaymentsView;
  onPay: () => Promise<void>;
} {
  const dispatch = useAppDispatch();
  const walletPublicKey = useAppSelector(selectWalletPublicKey);
  const wallet = useWalletPrivateAddress();
  const [lock, setLock] = useState(initialInvoicePayLock());
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [reveal, setReveal] = useState(initialAddressRevealChoice());
  const [paymentsEpoch, setPaymentsEpoch] = useState(0);
  const submitOrdinaryTransfer = useMemo(
    () =>
      buildInvoicePaySubmit({
        dispatch,
        ensureWalletPrivateAddress: wallet.ensureWalletPrivateAddress,
        ensureWalletScalar: wallet.ensureWalletScalar,
      }),
    [dispatch, wallet.ensureWalletPrivateAddress, wallet.ensureWalletScalar],
  );
  const payerPayments = useMemo(
    () =>
      invoicePayerPaymentsView({
        invoiceId: input.invoiceId,
        store: thisClientInvoiceOutgoingPayments(),
      }),
    [input.invoiceId, paymentsEpoch],
  );
  const onRevealChange = useCallback((on: boolean) => {
    setReveal((current) => setAddressRevealOn(current, on));
  }, []);
  const onPay = useCallback(async () => {
    if (lock === "locked" || !input.gate.canPay) {
      return;
    }
    setErrorMessage(undefined);
    setLock(invoicePayLockOnPress());
    try {
      applyInvoicePayOutcome({
        outcome: await runInvoicePrivatePayment({
          gate: input.gate,
          invoiceId: input.invoiceId,
          invoice: input.invoice,
          payerAccountAddress: walletPublicKey?.trim() ?? "",
          assetId: input.selectedAsset?.assetId ?? "",
          assetTokenContract: input.selectedAsset?.clientContract ?? "",
          reveal,
          submitOrdinaryTransfer,
        }),
        setReveal,
        setPaymentsEpoch,
        setLock,
        setErrorMessage,
      });
    } catch (error: unknown) {
      setLock(initialInvoicePayLock());
      setErrorMessage(
        error instanceof Error ? error.message : "Invoice payment failed.",
      );
    }
  }, [
    lock,
    input,
    walletPublicKey,
    reveal,
    submitOrdinaryTransfer,
  ]);
  return { lock, errorMessage, reveal, onRevealChange, payerPayments, onPay };
}
