import React from "react";
import { useLocation, useNavigate } from "react-router";
import {
  invoiceCreatedId,
  invoiceShareUrl,
} from "@/shared/lib/invoice/invoice-created-mode";
import { invoicePageView } from "../model/invoice-page-view";
import { useInvoiceRead } from "../lib/use-invoice-read";
import { Composer } from "./create";
import { InvoiceDetails } from "./details";
import "@/shared/styles/payment-links.css";

function CreatedInvoiceDialog(properties: {
  invoiceId: string;
}): React.JSX.Element | undefined {
  const navigate = useNavigate();
  const read = useInvoiceRead(properties.invoiceId);
  if (!read) {
    return undefined;
  }
  const view = invoicePageView(read);
  if (view.heading !== "Invoice") {
    return undefined;
  }
  return (
    <InvoiceDetails
      invoiceId={properties.invoiceId}
      amount={view.amount}
      asset={view.asset}
      description={view.description}
      expiresAt={view.expiresAt}
      shareUrl={invoiceShareUrl({
        origin: globalThis.location.origin,
        invoiceId: properties.invoiceId,
      })}
      close={() => {
        void navigate("/payment-links", { replace: true });
      }}
    />
  );
}

export function CreateInvoicePage(): React.JSX.Element {
  const location = useLocation();
  const createdId = invoiceCreatedId(location.search);
  return (
    <div className="workspace__inner pl-workspace">
      <Composer />
      {createdId ? <CreatedInvoiceDialog invoiceId={createdId} /> : undefined}
    </div>
  );
}

export function PaymentLinksPage(): React.JSX.Element {
  return <CreateInvoicePage />;
}
