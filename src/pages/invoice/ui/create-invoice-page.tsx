import React from "react";
import { useLocation, useNavigate } from "react-router";
import {
  invoiceCreatedId,
  invoiceShareUrl,
  readInvoiceKey,
} from "@/entities/invoice";
import { invoicePageView } from "../model/invoice-page-view";
import { useInvoiceRead } from "../lib/use-invoice-read";
import { Composer } from "./create";
import { InvoiceDetails } from "./details";
import { MyInvoices } from "./my-invoices";
import "@/shared/styles/payment-links.css";

function CreatedInvoiceDialog(properties: {
  invoiceId: string;
}): React.JSX.Element | undefined {
  const navigate = useNavigate();
  const { read } = useInvoiceRead(properties.invoiceId);
  if (!read) {
    return undefined;
  }
  const view = invoicePageView(read);
  if (view.heading !== "Invoice" && view.heading !== "Paid invoice") {
    return undefined;
  }
  const { invoice } = view;
  if (!invoice) {
    return undefined;
  }
  return (
    <InvoiceDetails
      invoiceId={properties.invoiceId}
      amount={invoice.amount}
      asset={invoice.asset}
      description={invoice.description}
      expiresAt={invoice.expiresAt}
      isPaid={view.heading === "Paid invoice"}
      shareUrl={invoiceShareUrl({
        origin: globalThis.location.origin,
        invoiceId: properties.invoiceId,
        key: readInvoiceKey(properties.invoiceId),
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
      <MyInvoices key={createdId ?? "list"} />
      {createdId ? (
        <CreatedInvoiceDialog key={createdId} invoiceId={createdId} />
      ) : undefined}
    </div>
  );
}

export function PaymentLinksPage(): React.JSX.Element {
  return <CreateInvoicePage />;
}
