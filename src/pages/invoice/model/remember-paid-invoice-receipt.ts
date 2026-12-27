import { getInvoice } from "@/shared/lib/invoice/invoice-api";
import { serializeInvoiceReceipt } from "@/shared/lib/invoice/invoice-receipt-json";
import { thisClientInvoiceReceiptStore } from "@/shared/lib/invoice/invoice-receipt-store";
import { getPrivacySdkClientOrThrow } from "@/shared/lib/privacy-sdk/transact-context.js";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import { paidInvoiceReceiptJson } from "./paid-invoice-receipt-json";

export async function rememberPaidInvoiceReceipt(input: {
  invoiceId: string;
  linkId: string;
  amount: string;
  asset: string;
  txId: string;
  commitment?: string;
  revealedAccountAddress?: string;
}): Promise<void> {
  const invoice = await getInvoice({
    apiBaseUrl: getRequiredApiBaseUrl(),
    invoiceId: input.invoiceId,
  });
  if (!invoice.known) {
    return;
  }
  const details = await getPrivacySdkClientOrThrow().getTransactionDetails(
    input.txId,
  );
  if (details.status !== "success") {
    return;
  }
  const receipt = paidInvoiceReceiptJson({ ...input, invoice, details });
  if (!receipt) {
    return;
  }
  thisClientInvoiceReceiptStore().remember({
    linkId: input.linkId,
    receiptJson: serializeInvoiceReceipt(receipt),
  });
}
