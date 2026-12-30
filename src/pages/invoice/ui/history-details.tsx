import { CircleCheck } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { useCatalogAssetIdentity } from "@/entities/asset";
import {
  formatInvoiceExpiry,
  type HistoryInvoice,
  type HistoryStatus,
  invoiceReference,
  invoiceShareUrl,
} from "@/entities/invoice";
import { DeactivateInvoice } from "@/features/cancel-invoice";
import { DownloadReceipt } from "@/features/invoice-receipt";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/ui/dialog";
import { formatInvoiceAmount } from "../lib/format-invoice-amount";
import { STATUS_TONE } from "../lib/history-status";
import { ShareLink } from "./share";

export function LinkStatus(properties: {
  status: HistoryStatus;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  return (
    <span className="pl-status" data-status={STATUS_TONE[properties.status]}>
      {translate(`history.status.${properties.status}`)}
    </span>
  );
}

function Info(properties: { invoice: HistoryInvoice }): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { invoiceId, paidAt, expiresAt } = properties.invoice;
  return (
    <dl className="pl-info">
      <div>
        <dt>{translate("history.reference")}</dt>
        <dd>{invoiceReference(invoiceId)}</dd>
      </div>
      {paidAt ? (
        <div>
          <dt>{translate("history.paidOn")}</dt>
          <dd>{formatInvoiceExpiry(paidAt)}</dd>
        </div>
      ) : (
        <div>
          <dt>{translate("expiry")}</dt>
          <dd>{formatInvoiceExpiry(expiresAt) || translate("noExpiry")}</dd>
        </div>
      )}
    </dl>
  );
}

function Order(properties: { invoice: HistoryInvoice }): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { asset, amount, description, status } = properties.invoice;
  const identity = useCatalogAssetIdentity(asset);
  return (
    <div className="pl-order">
      <div>
        <strong>
          {amount === undefined ? "—" : formatInvoiceAmount(amount)}{" "}
          {identity.ticker}
        </strong>
        <p dir="auto">
          {amount === undefined
            ? translate("history.lockedName")
            : description || translate("defaultName")}
        </p>
      </div>
      <LinkStatus status={status} />
    </div>
  );
}

function Actions(properties: {
  invoice: HistoryInvoice;
  accountAddress: string;
  refresh: () => Promise<unknown>;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { invoiceId, status, terms } = properties.invoice;
  const isOpen = status === "free" || status === "reserved";
  return (
    <>
      {status === "reserved" || status === "submitting" ? (
        <p role="status">{translate("history.waiting")}</p>
      ) : undefined}
      {status === "paid" && terms ? (
        <DownloadReceipt
          invoiceId={invoiceId}
          operationId={undefined}
          terms={terms}
        />
      ) : undefined}
      {isOpen ? (
        <DeactivateInvoice
          invoiceId={invoiceId}
          payeeAccountAddress={properties.accountAddress}
          refresh={properties.refresh}
        />
      ) : undefined}
    </>
  );
}

export function HistoryDetails(properties: {
  invoice: HistoryInvoice;
  accountAddress: string;
  close: () => void;
  refresh: () => Promise<unknown>;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { invoice } = properties;
  const { invoiceId, status, key, amount, createdAt } = invoice;
  const isActive = status === "free";
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          properties.close();
        }
      }}
    >
      <DialogContent className="pl-dialog" data-wallet-host="">
        <DialogTitle className="pl-dialog-title">
          {status === "paid" ? <CircleCheck size={21} /> : undefined}
          <span>
            {translate(status === "paid" ? "history.confirmed" : "details")}
          </span>
        </DialogTitle>
        <DialogDescription className="pl-dialog-subtitle">
          {isActive ? translate("shareHint") : formatInvoiceExpiry(createdAt)}
        </DialogDescription>
        <Order invoice={invoice} />
        {isActive && amount !== undefined ? (
          <ShareLink
            url={invoiceShareUrl({
              origin: globalThis.location.origin,
              invoiceId,
              key,
            })}
            urlTestId="history-share-url"
            qrTestId="history-share-qr"
            cardTestId="history-share"
          />
        ) : undefined}
        <Info invoice={invoice} />
        <Actions {...properties} />
      </DialogContent>
    </Dialog>
  );
}
