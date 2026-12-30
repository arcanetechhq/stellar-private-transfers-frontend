import React from "react";
import { CircleCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogDescription,
} from "@/shared/ui/dialog";
import { useCatalogAssetIdentity } from "@/entities/asset";
import {
  formatInvoiceExpiry,
  type HistoryStatus,
  invoiceReference,
  type OpenedTerms,
} from "@/entities/invoice";
import { DeactivateInvoice } from "@/features/cancel-invoice";
import { DownloadReceipt } from "@/features/invoice-receipt";
import { formatInvoiceAmount } from "../lib/format-invoice-amount";
import { LinkStatus } from "./history-details";
import { ShareLink } from "./share";

export function ShareDialog(properties: {
  title: string;
  description?: string | undefined;
  close: () => void;
  children: React.ReactNode;
}): React.JSX.Element {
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
          <CircleCheck size={21} />
          <span>{properties.title}</span>
        </DialogTitle>
        {properties.description ? (
          <DialogDescription className="pl-dialog-subtitle">
            {properties.description}
          </DialogDescription>
        ) : undefined}
        {properties.children}
      </DialogContent>
    </Dialog>
  );
}

type DetailsProperties = {
  invoiceId: string;
  amount: string;
  asset: string;
  description: string;
  expiresAt: string | undefined;
  status: HistoryStatus;
  terms: OpenedTerms | undefined;
  accountAddress: string;
  shareUrl: string;
  close: () => void;
  refresh: () => Promise<void>;
};

function headingKeys(status: HistoryStatus): [string, string] {
  if (status === "paid") {
    return ["paymentConfirmed.title", "paymentConfirmed.notice"];
  }
  return status === "free" ? ["ready", "shareHint"] : ["details", ""];
}

function DetailsActions(properties: DetailsProperties): React.JSX.Element {
  const { status, terms, invoiceId } = properties;
  return (
    <>
      {status === "paid" && terms ? (
        <DownloadReceipt
          invoiceId={invoiceId}
          operationId={undefined}
          terms={terms}
        />
      ) : undefined}
      {status === "free" || status === "reserved" ? (
        <DeactivateInvoice
          invoiceId={invoiceId}
          payeeAccountAddress={properties.accountAddress}
          refresh={properties.refresh}
        />
      ) : undefined}
    </>
  );
}

export function InvoiceDetails(
  properties: DetailsProperties,
): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const identity = useCatalogAssetIdentity(properties.asset);
  const ticker = identity.ticker || properties.asset;
  const expiry = properties.expiresAt
    ? formatInvoiceExpiry(properties.expiresAt)
    : translate("noExpiry");
  const [title, description] = headingKeys(properties.status);
  return (
    <ShareDialog
      title={translate(title)}
      description={description ? translate(description) : undefined}
      close={properties.close}
    >
      <div className="pl-order">
        <div>
          <strong>
            {formatInvoiceAmount(properties.amount)} {ticker}
          </strong>
          <p dir="auto" data-testid="invoice-description">
            {properties.description || translate("defaultName")}
          </p>
        </div>
        <LinkStatus status={properties.status} />
      </div>
      {properties.status === "free" ? (
        <ShareLink
          url={properties.shareUrl}
          urlTestId="create-invoice-share-url"
          qrTestId="invoice-share-qr"
          cardTestId="invoice-created-share"
        />
      ) : undefined}
      <dl className="pl-info">
        <div>
          <dt>{translate("reference")}</dt>
          <dd>{invoiceReference(properties.invoiceId)}</dd>
        </div>
        <div>
          <dt>{translate("expiry")}</dt>
          <dd>{expiry}</dd>
        </div>
      </dl>
      <DetailsActions {...properties} />
    </ShareDialog>
  );
}
