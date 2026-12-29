import {
  invoiceCancelProofMessage,
  InvoiceRequestError,
  postInvoiceCancel,
} from "@/entities/invoice";

const HTTP_CONFLICT = 409;

export type CancelResult = "cancelled" | "beingPaid" | "notSigned" | "failed";

export type InvoiceCanceller = {
  apiBaseUrl: string;
  accountAddress: string;
  now: () => Date;
  sign: (message: string) => Promise<string>;
};

export async function cancelInvoice(
  canceller: InvoiceCanceller,
  invoiceId: string,
): Promise<CancelResult> {
  const { apiBaseUrl, accountAddress } = canceller;
  const time = canceller.now().toISOString();
  let signature: string;
  try {
    signature = await canceller.sign(
      invoiceCancelProofMessage({ invoiceId, accountAddress, time }),
    );
  } catch {
    return "notSigned";
  }
  try {
    await postInvoiceCancel({
      apiBaseUrl,
      invoiceId,
      accountAddress,
      time,
      signature,
    });
    return "cancelled";
  } catch (error) {
    return error instanceof InvoiceRequestError &&
      error.status === HTTP_CONFLICT
      ? "beingPaid"
      : "failed";
  }
}
