import { useCallback } from "react";
import {
  type SentPayment,
  thisClientPaymentRecords,
  type UnsettledPayment,
} from "./payment-records";
import { useSentPayment } from "./use-sent-payment";
import {
  type UnsettledPaymentState,
  useUnsettledPayment,
  useUnsettledResult,
} from "./use-unsettled-payment";

export type OwnPayment = {
  sent: SentPayment | undefined;
  unsettled: UnsettledPaymentState | undefined;
  rememberSent: (sent: SentPayment) => void;
  rememberUnsettled: (payment: UnsettledPayment) => void;
  forgetUnsettled: () => void;
  retryCollectLink: (() => Promise<void>) | undefined;
};

// NOTE: The server does not return an expired invoice, so its payee is known only from the record of the payment. Older records do not have it.
export function useOwnPayment(input: {
  invoiceId: string;
  payeeAccountAddress?: string;
  isPaying?: boolean;
}): OwnPayment {
  const { invoiceId, isPaying = false } = input;
  const payeeAccountAddress =
    input.payeeAccountAddress ??
    thisClientPaymentRecords().read(invoiceId).payeeAccountAddress;
  const { sent, rememberSent, completeSent, retryCollectLink } = useSentPayment(
    { invoiceId, payeeAccountAddress },
  );
  const { unsettled, rememberUnsettled, forgetUnsettled } =
    useUnsettledPayment(invoiceId);
  const unsettledState = useUnsettledResult({
    payment: isPaying || sent ? undefined : unsettled,
    onSent: completeSent,
    onNotSent: forgetUnsettled,
  });
  return {
    sent,
    unsettled: unsettledState,
    rememberSent,
    rememberUnsettled: useCallback(
      (payment) => {
        thisClientPaymentRecords().remember(invoiceId, { payeeAccountAddress });
        rememberUnsettled(payment);
      },
      [invoiceId, payeeAccountAddress, rememberUnsettled],
    ),
    forgetUnsettled,
    retryCollectLink: payeeAccountAddress ? retryCollectLink : undefined,
  };
}
