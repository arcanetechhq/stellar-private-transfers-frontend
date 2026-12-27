import { Check } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import type { InvoiceReceiptPage } from "../model/private-payment-link-view";
import { useInvoiceExpiry } from "../model/use-invoice-expiry";
import { useCatalogAssetIdentity } from "@/entities/asset";
import { PaymentTicket } from "@/shared/ui/payment-composer";
import { formatInvoiceExpiry } from "@/shared/lib/invoice/format-invoice-expiry";
import { invoiceReference } from "@/shared/lib/invoice/invoice-reference";
import { shortenStellarAddress } from "@/shared/lib/shorten-stellar-address";

const AMOUNT_FRACTION_DIGITS = 2;

function formatReceiptAmount(amount: string): string {
  const [whole, fraction = ""] = amount.split(".");
  return (
    BigInt(whole || "0").toLocaleString("en-US") +
    "." +
    fraction.padEnd(AMOUNT_FRACTION_DIGITS, "0")
  );
}

function InvoicePaidBanner(): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  return (
    <div className="pl-confirmed pl-success" role="status">
      <span>
        <Check size={25} />
      </span>
      <h1>{translate("invoicePaid")}</h1>
      <p>{translate("paidNotice")}</p>
    </div>
  );
}

function ReceiptTicket(properties: {
  view: InvoiceReceiptPage;
}): React.JSX.Element {
  const { t: translate } = useTranslation("invoice");
  const { t: translateLinks } = useTranslation("paymentLinks");
  const identity = useCatalogAssetIdentity(properties.view.asset);
  const sender = properties.view.revealedAccountAddress
    ? shortenStellarAddress(properties.view.revealedAccountAddress)
    : translateLinks("unknownSender");
  return (
    <div data-testid="invoice-receipt">
      <PaymentTicket
        label={translateLinks("invoicePaid")}
        identity={
          properties.view.revealedAccountAddress ? (
            <span data-testid="receipt-revealed-address">{sender}</span>
          ) : (
            <span>{sender}</span>
          )
        }
        amountLabel={translateLinks("amountPaid")}
        formattedAmount={formatReceiptAmount(properties.view.amount)}
        assetId={identity.ticker || properties.view.asset}
        amountTestId="receipt-amount"
      >
        <span data-testid="receipt-asset">
          {identity.ticker || properties.view.asset}
        </span>
      </PaymentTicket>
      {properties.view.addressWarning ? (
        <p data-testid="receipt-address-warning" role="status">
          {translate("addressNotConfirmed")}
        </p>
      ) : undefined}
    </div>
  );
}

function ReceiptMeta(properties: {
  paymentLinkId: string;
  expiresAt: string | undefined;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const expiry = properties.expiresAt
    ? formatInvoiceExpiry(properties.expiresAt)
    : translate("noExpiry");
  return (
    <dl className="pl-info">
      <div>
        <dt>{translate("expiry")}</dt>
        <dd data-testid="receipt-expires">{expiry}</dd>
      </div>
      <div>
        <dt>{translate("reference")}</dt>
        <dd data-testid="receipt-reference">
          {invoiceReference(properties.paymentLinkId)}
        </dd>
      </div>
    </dl>
  );
}

function InvoiceReceiptBody(properties: {
  view: InvoiceReceiptPage;
  expiresAt: string | undefined;
}): React.JSX.Element {
  return (
    <>
      <InvoicePaidBanner />
      <ReceiptTicket view={properties.view} />
      <ReceiptMeta
        paymentLinkId={properties.view.paymentLinkId}
        expiresAt={properties.expiresAt}
      />
    </>
  );
}

function InvoiceReceiptFromNetwork(properties: {
  view: InvoiceReceiptPage;
}): React.JSX.Element {
  const expiresAt = useInvoiceExpiry(properties.view.invoiceId);
  return <InvoiceReceiptBody view={properties.view} expiresAt={expiresAt} />;
}

export function InvoiceReceipt(properties: {
  view: InvoiceReceiptPage;
  expiresAt?: string;
  expiryFromFile?: boolean;
}): React.JSX.Element {
  if (properties.expiryFromFile) {
    return (
      <InvoiceReceiptBody
        view={properties.view}
        expiresAt={properties.expiresAt}
      />
    );
  }
  return <InvoiceReceiptFromNetwork view={properties.view} />;
}
