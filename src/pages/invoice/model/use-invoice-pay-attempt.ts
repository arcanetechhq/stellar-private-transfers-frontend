import {
  useCallback,
  useMemo,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useWalletPrivateAddress } from "@/features/register-private-address";
import type { InvoiceRead } from "@/shared/lib/invoice/invoice-api";
import { failureMessage, reportFailure } from "@/shared/lib/failure";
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

async function payPrivateInvoiceAttempt(input: {
  input: {
    invoiceId: string;
    invoice: KnownInvoice;
    gate: InvoicePayGate;
    selectedAsset: SelectedPayAsset | undefined;
  };
  walletPublicKey: string | undefined;
  reveal: AddressRevealChoice;
  submitOrdinaryTransfer: ReturnType<typeof buildInvoicePaySubmit>;
  setReveal: Dispatch<SetStateAction<AddressRevealChoice>>;
  setPaymentsEpoch: Dispatch<SetStateAction<number>>;
  setLock: Dispatch<SetStateAction<InvoicePayLock>>;
  setErrorMessage: Dispatch<SetStateAction<string | undefined>>;
}): Promise<void> {
  applyInvoicePayOutcome({
    outcome: await runInvoicePrivatePayment({
      gate: input.input.gate,
      invoiceId: input.input.invoiceId,
      invoice: input.input.invoice,
      payerAccountAddress: input.walletPublicKey?.trim() ?? "",
      assetId: input.input.selectedAsset?.assetId ?? "",
      assetTokenContract: input.input.selectedAsset?.clientContract ?? "",
      reveal: input.reveal,
      submitOrdinaryTransfer: input.submitOrdinaryTransfer,
    }),
    setReveal: input.setReveal,
    setPaymentsEpoch: input.setPaymentsEpoch,
    setLock: input.setLock,
    setErrorMessage: input.setErrorMessage,
  });
}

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
        invoiceId: input.invoiceId,
        ensureWalletPrivateAddress: wallet.ensureWalletPrivateAddress,
        ensureWalletScalar: wallet.ensureWalletScalar,
      }),
    [dispatch, input.invoiceId, wallet],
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
      await payPrivateInvoiceAttempt({
        input,
        walletPublicKey,
        reveal,
        submitOrdinaryTransfer,
        setReveal,
        setPaymentsEpoch,
        setLock,
        setErrorMessage,
      });
    } catch (error: unknown) {
      setLock(initialInvoicePayLock());
      reportFailure("invoice", error);
      setErrorMessage(failureMessage(error, "Invoice payment failed."));
    }
  }, [lock, input, walletPublicKey, reveal, submitOrdinaryTransfer]);
  return { lock, errorMessage, reveal, onRevealChange, payerPayments, onPay };
}
