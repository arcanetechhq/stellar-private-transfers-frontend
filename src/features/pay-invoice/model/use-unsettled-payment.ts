import { useCallback, useEffect, useState } from "react";
import { readOperationOutcome } from "@/entities/pending-private-operation";
import {
  type SentPayment,
  thisClientPaymentRecords,
  type UnsettledPayment,
} from "./payment-records";

const CHECK_INTERVAL_MS = 2000;

export type UnsettledPaymentState = { canPayAgain: boolean };

export function useUnsettledPayment(invoiceId: string): {
  unsettled: UnsettledPayment | undefined;
  rememberUnsettled: (payment: UnsettledPayment) => void;
  forgetUnsettled: () => void;
} {
  const [unsettled, setUnsettled] = useState(
    () => thisClientPaymentRecords().read(invoiceId).unsettled,
  );
  const rememberUnsettled = useCallback(
    (payment: UnsettledPayment) => {
      thisClientPaymentRecords().remember(invoiceId, { unsettled: payment });
      setUnsettled(payment);
    },
    [invoiceId],
  );
  const forgetUnsettled = useCallback(() => {
    thisClientPaymentRecords().remember(invoiceId, { unsettled: undefined });
    setUnsettled(() => thisClientPaymentRecords().read(invoiceId).unsettled);
  }, [invoiceId]);
  return { unsettled, rememberUnsettled, forgetUnsettled };
}

// NOTE: The main layout keeps asking the relay about unfinished operations and stores the answers. This hook only reads them.
export function useUnsettledResult(input: {
  payment: UnsettledPayment | undefined;
  onSent: (sent: SentPayment) => Promise<void>;
  onNotSent: () => void;
}): UnsettledPaymentState | undefined {
  const { payment, onSent, onNotSent } = input;
  const [canPayAgain, setCanPayAgain] = useState(false);

  useEffect(() => {
    if (!payment) {
      setCanPayAgain(false);
      return;
    }
    let isActive = true;
    const check = async () => {
      const outcome = await readOperationOutcome(payment);
      if (!isActive) {
        return;
      }
      setCanPayAgain(outcome.kind === "unknown");
      if (outcome.kind === "sent") {
        const { escrowNonce } = payment;
        isActive = false;
        await onSent({
          transactionId: outcome.txId,
          ...(escrowNonce ? { escrowNonce } : {}),
        });
      }
      if (outcome.kind === "notSent") {
        onNotSent();
      }
    };
    void check();
    const interval = setInterval(() => void check(), CHECK_INTERVAL_MS);
    return () => {
      isActive = false;
      clearInterval(interval);
    };
  }, [payment, onSent, onNotSent]);

  return payment ? { canPayAgain } : undefined;
}
