import React from "react";
import { useLocation, useNavigate } from "react-router";
import {
  type HistoryStatus,
  invoiceCreatedId,
  invoiceShareUrl,
  readInvoiceKey,
} from "@/entities/invoice";
import {
  type InvoicePageView,
  invoicePageView,
} from "../model/invoice-page-view";
import { useInvoiceRead } from "../lib/use-invoice-read";
import { Composer } from "./create";
import { InvoiceDetails } from "./details";
import { MyInvoices } from "./my-invoices";
import "@/shared/styles/payment-links.css";

function createdStatus(view: InvoicePageView): HistoryStatus | undefined {
  if (view.heading === "Paid invoice") {
    return "paid";
  }
  if (view.heading === "Cancelled invoice") {
    return "cancelled";
  }
  return view.heading === "Invoice" ? view.invoice.status : undefined;
}

function CreatedInvoiceDialog(properties: {
  invoiceId: string;
}): React.JSX.Element | undefined {
  const navigate = useNavigate();
  const { read, refresh } = useInvoiceRead(properties.invoiceId);
  if (!read) {
    return undefined;
  }
  const view = invoicePageView(read);
  const status = createdStatus(view);
  const invoice = "invoice" in view ? view.invoice : undefined;
  if (!status || !invoice) {
    return undefined;
  }
  const { seal, amount, description } = invoice;
  return (
    <InvoiceDetails
      invoiceId={properties.invoiceId}
      amount={amount}
      asset={invoice.asset}
      description={description}
      expiresAt={invoice.expiresAt}
      status={status}
      terms={
        seal
          ? {
              amount,
              description,
              amountSalt: seal.amountSalt,
              descriptionSalt: seal.descriptionSalt,
            }
          : undefined
      }
      accountAddress={invoice.accountAddress}
      refresh={refresh}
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
      <MyInvoices />
      {createdId ? (
        <CreatedInvoiceDialog key={createdId} invoiceId={createdId} />
      ) : undefined}
    </div>
  );
}

export function PaymentLinksPage(): React.JSX.Element {
  return <CreateInvoicePage />;
}
