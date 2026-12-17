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
import {
  defaultInvoicePaySource,
  type InvoicePayGate,
  type InvoicePaySource,
} from "./invoice-pay-gate";
import {
  initialInvoicePayLock,
  invoicePayLockOnOutcome,
  invoicePayLockOnPress,
  type InvoicePayLock,
} from "./invoice-pay-lock";
import type { PayInvoiceOutcome } from "./pay-invoice-from-private-balance";
import {
  buildOrdinaryTransferSubmit,
  runPrivateInvoicePayAttempt,
  runPublicInvoicePayAttempt,
} from "./run-invoice-pay-attempt";
import type { SelectedPayAsset } from "./use-invoice-pay-assets";
import { unlockMessage } from "./invoice-pay-labels";

function failureMessageFromOutcome(
  outcome: PayInvoiceOutcome,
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

export function useInvoicePaySession(hasPrivateAddress: boolean) {
  const [selectedSource, setSelectedSource] = useState<InvoicePaySource>(() =>
    defaultInvoicePaySource(hasPrivateAddress),
  );
  const [lock, setLock] = useState<InvoicePayLock>(initialInvoicePayLock());
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  useEffect(() => {
    setSelectedSource(defaultInvoicePaySource(hasPrivateAddress));
  }, [hasPrivateAddress]);
  const onSelectSource = useCallback(
    (source: InvoicePaySource) => {
      if (lock === "locked") {
        return;
      }
      setSelectedSource(source);
      setErrorMessage(undefined);
    },
    [lock],
  );
  return {
    selectedSource,
    lock,
    errorMessage,
    setLock,
    setErrorMessage,
    onSelectSource,
  };
}

export function useInvoicePayOnPay(input: {
  invoiceId: string;
  amount: string;
  gate: InvoicePayGate;
  lock: InvoicePayLock;
  selectedAsset: SelectedPayAsset | undefined;
  setLock: Dispatch<SetStateAction<InvoicePayLock>>;
  setErrorMessage: Dispatch<SetStateAction<string | undefined>>;
}) {
  const dispatch = useAppDispatch();
  const walletPublicKey = useAppSelector(selectWalletPublicKey);
  const wallet = useWalletPrivateAddress();
  const submitOrdinaryTransfer = useMemo(
    () =>
      buildOrdinaryTransferSubmit({
        dispatch,
        ensureWalletPrivateAddress: wallet.ensureWalletPrivateAddress,
        ensureWalletScalar: wallet.ensureWalletScalar,
      }),
    [dispatch, wallet.ensureWalletPrivateAddress, wallet.ensureWalletScalar],
  );
  const {
    invoiceId,
    amount,
    gate,
    lock,
    selectedAsset,
    setLock,
    setErrorMessage,
  } = input;
  return useCallback(async () => {
    if (lock === "locked" || !gate.canPay) {
      return;
    }
    setErrorMessage(undefined);
    setLock(invoicePayLockOnPress());
    const payerAccountAddress = walletPublicKey?.trim() ?? "";
    const shared = {
      gate,
      invoiceId,
      payerAccountAddress,
      selectedAsset,
      amount,
    };
    const outcome =
      gate.source === "public"
        ? await runPublicInvoicePayAttempt({ ...shared, dispatch })
        : await runPrivateInvoicePayAttempt({
            ...shared,
            submitOrdinaryTransfer,
          });
    setLock((current) => invoicePayLockOnOutcome(current, outcome));
    setErrorMessage(failureMessageFromOutcome(outcome));
  }, [
    lock,
    gate,
    invoiceId,
    amount,
    selectedAsset,
    walletPublicKey,
    submitOrdinaryTransfer,
    dispatch,
    setLock,
    setErrorMessage,
  ]);
}
