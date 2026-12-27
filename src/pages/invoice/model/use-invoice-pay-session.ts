import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useWalletPrivateAddress } from "@/features/register-private-address";
import { type AddressRevealChoice } from "./address-reveal-choice";
import {
  defaultInvoicePaySource,
  invoicePaySourceOnPrivateAddressChange,
  type InvoicePayGate,
  type InvoicePaySource,
} from "./invoice-pay-gate";
import {
  initialInvoicePayLock,
  invoicePayLockOnOutcome,
  invoicePayLockOnPress,
  type InvoicePayLock,
} from "./invoice-pay-lock";
import {
  browserInvoicePayLockStorage,
  clearPersistedInvoicePayLock,
  readPersistedInvoicePayLock,
  writePersistedInvoicePayLock,
} from "./invoice-pay-lock-persist";
import {
  invoicePayerPaymentsView,
  thisClientInvoiceOutgoingPayments,
  type InvoicePayerPaymentsView,
} from "./invoice-outgoing-payments";
import type { CompleteInvoicePrivatePaymentOutcome } from "./complete-invoice-private-payment";
import type { PayInvoiceOutcome } from "./pay-invoice-from-private-balance";
import { applyInvoicePayOutcome } from "./apply-invoice-pay-outcome";
import {
  buildOrdinaryTransferSubmit,
  runPublicInvoicePayAttempt,
} from "./run-invoice-pay-attempt";
import { runPrivateInvoicePayFromSession } from "./run-private-invoice-pay-from-session";
import type { SelectedPayAsset } from "./use-invoice-pay-assets";
import { unlockMessage } from "./invoice-pay-labels";

function failureMessageFromOutcome(
  outcome: PayInvoiceOutcome | CompleteInvoicePrivatePaymentOutcome,
): string | undefined {
  if (
    outcome.kind === "not_built" ||
    outcome.kind === "wallet_rejected" ||
    outcome.kind === "network_rejected"
  ) {
    return unlockMessage(outcome.kind);
  }
  return undefined;
}

function isLinkPresented(
  outcome: PayInvoiceOutcome | CompleteInvoicePrivatePaymentOutcome,
): outcome is Extract<
  CompleteInvoicePrivatePaymentOutcome,
  { kind: "link_presented" }
> {
  return outcome.kind === "link_presented";
}

export function useInvoicePaySession(input: {
  hasPrivateAddress: boolean;
  invoiceId?: string;
  addressReveal?: boolean;
}) {
  const hasPrivateAddress = input.hasPrivateAddress;
  const invoiceId = input.invoiceId;
  const addressReveal = input.addressReveal ?? true;
  const lockStorage = browserInvoicePayLockStorage();
  const [selectedSource, setSelectedSource] = useState<InvoicePaySource>(() =>
    defaultInvoicePaySource(hasPrivateAddress),
  );
  const [sourceChosenByPayer, setSourceChosenByPayer] = useState(false);
  const [lock, setLock] = useState<InvoicePayLock>(() => {
    if (!invoiceId || !lockStorage) {
      return initialInvoicePayLock();
    }
    return readPersistedInvoicePayLock(invoiceId, lockStorage)?.lock ??
      initialInvoicePayLock();
  });
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [reveal, setReveal] = useState<AddressRevealChoice>({
    on: addressReveal,
    frozen: true,
  });
  const [paymentsEpoch, setPaymentsEpoch] = useState(0);
  useEffect(() => {
    setSelectedSource((current) =>
      invoicePaySourceOnPrivateAddressChange({
        hasPrivateAddress,
        selectedSource: current,
        sourceChosenByPayer,
      }),
    );
  }, [hasPrivateAddress, sourceChosenByPayer]);
  useEffect(() => {
    if (!invoiceId || !lockStorage) {
      return;
    }
    if (lock === "locked") {
      writePersistedInvoicePayLock(invoiceId, { lock }, lockStorage);
      return;
    }
    clearPersistedInvoicePayLock(invoiceId, lockStorage);
  }, [invoiceId, lock, lockStorage]);
  const onSelectSource = useCallback(
    (source: InvoicePaySource) => {
      if (lock === "locked") {
        return;
      }
      setSourceChosenByPayer(true);
      setSelectedSource(source);
      setErrorMessage(undefined);
    },
    [lock],
  );
  const onRevealChange = useCallback(() => {
    return;
  }, []);
  return {
    selectedSource,
    lock,
    errorMessage,
    reveal,
    paymentsEpoch,
    setLock,
    setErrorMessage,
    setReveal,
    setPaymentsEpoch,
    onSelectSource,
    onRevealChange,
  };
}

export function useInvoicePayerPayments(input: {
  invoiceId: string;
  paymentsEpoch: number;
}): InvoicePayerPaymentsView {
  return useMemo(
    () =>
      invoicePayerPaymentsView({
        invoiceId: input.invoiceId,
        store: thisClientInvoiceOutgoingPayments(),
      }),
    [input.invoiceId, input.paymentsEpoch],
  );
}

export function useInvoicePayOnPay(input: {
  invoiceId: string;
  invoice: { amount: string; asset: string };
  gate: InvoicePayGate;
  lock: InvoicePayLock;
  selectedAsset: SelectedPayAsset | undefined;
  reveal: AddressRevealChoice;
  setLock: Dispatch<SetStateAction<InvoicePayLock>>;
  setErrorMessage: Dispatch<SetStateAction<string | undefined>>;
  setReveal: Dispatch<SetStateAction<AddressRevealChoice>>;
  setPaymentsEpoch: Dispatch<SetStateAction<number>>;
}) {
  const dispatch = useAppDispatch();
  const walletPublicKey = useAppSelector(selectWalletPublicKey);
  const wallet = useWalletPrivateAddress();
  const submitOrdinaryTransfer = useMemo(
    () =>
      buildOrdinaryTransferSubmit({
        dispatch,
        invoiceId: input.invoiceId,
        ensureWalletPrivateAddress: wallet.ensureWalletPrivateAddress,
        ensureWalletScalar: wallet.ensureWalletScalar,
      }),
    [
      dispatch,
      input.invoiceId,
      wallet.ensureWalletPrivateAddress,
      wallet.ensureWalletScalar,
    ],
  );
  return useCallback(async () => {
    if (input.lock === "locked" || !input.gate.canPay) {
      return;
    }
    input.setErrorMessage(undefined);
    input.setLock(invoicePayLockOnPress());
    const payerAccountAddress = walletPublicKey?.trim() ?? "";
    if (input.gate.source === "public") {
      const outcome = await runPublicInvoicePayAttempt({
        gate: input.gate,
        invoiceId: input.invoiceId,
        payerAccountAddress,
        selectedAsset: input.selectedAsset,
        amount: input.invoice.amount,
        asset: input.invoice.asset,
        reveal: input.reveal,
        dispatch,
        ensureWalletPrivateAddress: wallet.ensureWalletPrivateAddress,
        ensureWalletScalar: wallet.ensureWalletScalar,
      });
      if (isLinkPresented(outcome)) {
        applyInvoicePayOutcome({
          outcome,
          setReveal: input.setReveal,
          setPaymentsEpoch: input.setPaymentsEpoch,
          setLock: input.setLock,
          setErrorMessage: input.setErrorMessage,
        });
        return;
      }
      input.setLock((current) => invoicePayLockOnOutcome(current, outcome));
      input.setErrorMessage(failureMessageFromOutcome(outcome));
      return;
    }
    await runPrivateInvoicePayFromSession({
      gate: input.gate,
      invoiceId: input.invoiceId,
      invoice: input.invoice,
      payerAccountAddress,
      selectedAsset: input.selectedAsset,
      reveal: input.reveal,
      submitOrdinaryTransfer,
      setReveal: input.setReveal,
      setPaymentsEpoch: input.setPaymentsEpoch,
      setLock: input.setLock,
      setErrorMessage: input.setErrorMessage,
    });
  }, [input, walletPublicKey, submitOrdinaryTransfer, dispatch]);
}
