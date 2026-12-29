import { useCallback, useState } from "react";
import { createCollectLink } from "../lib/create-collect-link";
import { type SentPayment, thisClientPaymentRecords } from "./payment-records";
import { withCollectLink } from "./send-invoice-payment";

export function useSentPayment(input: {
  invoiceId: string;
  payeeAccountAddress: string | undefined;
}): {
  sent: SentPayment | undefined;
  rememberSent: (sent: SentPayment) => void;
  completeSent: (sent: SentPayment) => Promise<void>;
  retryCollectLink: () => Promise<void>;
} {
  const { invoiceId, payeeAccountAddress } = input;
  const [sent, setSent] = useState(
    () => thisClientPaymentRecords().read(invoiceId).sent,
  );
  const rememberSent = useCallback(
    (payment: SentPayment) => {
      thisClientPaymentRecords().remember(invoiceId, {
        payeeAccountAddress,
        sent: payment,
        unsettled: undefined,
      });
      setSent(payment);
    },
    [invoiceId, payeeAccountAddress],
  );
  const completeSent = useCallback(
    async (payment: SentPayment) => {
      rememberSent(payment);
      if (!payeeAccountAddress) {
        return;
      }
      rememberSent(
        await withCollectLink(payment, (note) =>
          createCollectLink({ payeeAccountAddress, ...note }),
        ),
      );
    },
    [rememberSent, payeeAccountAddress],
  );
  const retryCollectLink = useCallback(async () => {
    if (sent) {
      await completeSent(sent);
    }
  }, [sent, completeSent]);
  return { sent, rememberSent, completeSent, retryCollectLink };
}
