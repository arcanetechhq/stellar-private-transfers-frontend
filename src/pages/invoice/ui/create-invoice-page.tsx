import React from "react";
import { CreateInvoiceScreen } from "@/features/create-invoice";
import "@/shared/styles/invoice-page.css";
import "@/shared/styles/transfer-flow.css";

export function CreateInvoicePage(): React.JSX.Element {
  return (
    <div className="invoice-route">
      <CreateInvoiceScreen />
    </div>
  );
}
