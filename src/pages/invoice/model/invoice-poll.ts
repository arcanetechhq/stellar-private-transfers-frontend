import { type InvoiceRead, isFinalInvoiceRead } from "@/entities/invoice";

const PAYMENT_POLL_MS = 3000;
const IDLE_POLL_MS = 10_000;

export type InvoicePoll = { read: InvoiceRead; isOutage: boolean };

// NOTE: A short outage must not turn a payment in progress into an unknown invoice, so the page keeps the last answer and asks again.
export function invoicePollAfter(
  previous: InvoicePoll | undefined,
  answer: InvoiceRead | undefined,
): InvoicePoll {
  if (answer) {
    return { read: answer, isOutage: false };
  }
  return {
    read: previous?.read ?? { known: false, expired: false },
    isOutage: true,
  };
}

export function nextInvoicePollMs(poll: InvoicePoll): number | undefined {
  const { read, isOutage } = poll;
  if (!isOutage && isFinalInvoiceRead(read)) {
    return undefined;
  }
  return read.known && read.status !== "free" ? PAYMENT_POLL_MS : IDLE_POLL_MS;
}
