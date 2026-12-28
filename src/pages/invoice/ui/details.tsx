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
import { formatInvoiceExpiry } from "@/entities/invoice";
import { formatInvoiceAmount } from "../lib/format-invoice-amount";
import { ShareLink } from "./share";

export function ShareDialog(properties: {
  title: string;
  description?: string;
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

export function InvoiceDetails(properties: {
  invoiceId: string;
  amount: string;
  asset: string;
  description: string;
  expiresAt: string | undefined;
  isPaid: boolean;
  shareUrl: string;
  close: () => void;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const identity = useCatalogAssetIdentity(properties.asset);
  const ticker = identity.ticker || properties.asset;
  const expiry = properties.expiresAt
    ? formatInvoiceExpiry(properties.expiresAt)
    : translate("noExpiry");
  return (
    <ShareDialog
      title={translate(
        properties.isPaid ? "paymentConfirmed.title" : "ready",
      )}
      description={translate(
        properties.isPaid ? "paymentConfirmed.notice" : "shareHint",
      )}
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
      </div>
      <ShareLink
        url={properties.shareUrl}
        urlTestId="create-invoice-share-url"
        qrTestId="invoice-share-qr"
        cardTestId="invoice-created-share"
      />
      <dl className="pl-info">
        <div>
          <dt>{translate("expiry")}</dt>
          <dd>{expiry}</dd>
        </div>
      </dl>
    </ShareDialog>
  );
}
