import { type HistoryInvoice, invoiceReference } from "@/entities/invoice";

export function filterHistory(
  invoices: HistoryInvoice[],
  filter: { search: string; status: string; fallbackName: string },
): HistoryInvoice[] {
  const { status, fallbackName } = filter;
  const query = filter.search.trim().toLowerCase();
  return invoices.filter(
    (invoice) =>
      (status === "all" || invoice.status === status) &&
      [
        invoice.description || fallbackName,
        invoiceReference(invoice.invoiceId),
        invoice.amount ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(query),
  );
}
