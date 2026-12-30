import React from "react";
import { ArrowRight, Clock3, Loader2, LockKeyhole } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useParams } from "react-router";
import { useAppSelector } from "@/store";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useCatalogAssetIdentity } from "@/entities/asset";
import {
  formatInvoiceExpiry,
  invoiceReference,
  type InvoiceStatus,
  type KnownInvoice,
} from "@/entities/invoice";
import { CancelInvoice } from "@/features/cancel-invoice";
import { ReceiptFilePicker } from "@/features/invoice-receipt";
import Arcn from "@/shared/assets/logo-arcn";
import { invoicePageView } from "../model/invoice-page-view";
import { useInvoiceRead } from "../lib/use-invoice-read";
import { ConnectWalletButton } from "./connect-wallet-button";
import { FrozenReveal } from "./frozen-reveal";
import { InvoiceOutcome } from "./invoice-outcome";
import { PaymentSummary } from "./summary";
import "@/shared/styles/payment-links.css";

function ContinuePayment(properties: { invoiceId: string }): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const connected = Boolean(useAppSelector(selectWalletPublicKey));
  const { hash } = useLocation();
  if (!connected) {
    return <ConnectWalletButton label={translate("connectToPay")} />;
  }
  return (
    <Link
      to={{ pathname: "/pay/" + properties.invoiceId + "/confirm", hash }}
      className="pl-primary"
      data-testid="invoice-pay-continue"
    >
      {translate("continue")}
      <ArrowRight size={18} />
    </Link>
  );
}

function PaymentInProgress(properties: {
  status: InvoiceStatus;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const text = properties.status === "submitting" ? "submitting" : "reserved";
  return (
    <div
      className="pl-confirmed pl-pending"
      role="status"
      data-testid="invoice-in-progress"
    >
      <span>
        <Clock3 size={25} />
      </span>
      <h1>{translate(`${text}.title`)}</h1>
      <p>{translate(`${text}.notice`)}</p>
    </div>
  );
}

function CheckoutAction(properties: {
  invoiceId: string;
  invoice: KnownInvoice;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("paymentLinks");
  const wallet = useAppSelector(selectWalletPublicKey)?.trim();
  const { status, accountAddress } = properties.invoice;
  if (status !== "free") {
    return undefined;
  }
  if (wallet === accountAddress) {
    return <p className="pl-message">{translate("ownInvoice")}</p>;
  }
  return <ContinuePayment invoiceId={properties.invoiceId} />;
}

function OpenInvoice(properties: {
  invoiceId: string;
  invoice: KnownInvoice;
  refresh: () => Promise<void>;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { invoice, invoiceId } = properties;
  const identity = useCatalogAssetIdentity(invoice.asset);
  const expiry = invoice.expiresAt
    ? formatInvoiceExpiry(invoice.expiresAt)
    : translate("noExpiry");
  return (
    <>
      {invoice.status === "free" ? undefined : (
        <PaymentInProgress status={invoice.status} />
      )}
      <PaymentSummary
        pending={invoice.status === "submitting"}
        amount={invoice.amount}
        assetId={identity.ticker || invoice.asset}
        note={invoice.description}
        recipient={invoice.accountAddress}
        noteTestId="invoice-description"
      />
      <dl className="pl-info">
        <div>
          <dt>{translate("reference")}</dt>
          <dd>{invoiceReference(invoiceId)}</dd>
        </div>
        <div>
          <dt>{translate("expiry")}</dt>
          <dd data-testid="invoice-expires">{expiry}</dd>
        </div>
      </dl>
      <FrozenReveal addressReveal={invoice.addressReveal} />
      <CheckoutAction invoiceId={invoiceId} invoice={invoice} />
      {invoice.status === "submitting" ? undefined : (
        <CancelInvoice
          invoiceId={invoiceId}
          payeeAccountAddress={invoice.accountAddress}
          refresh={properties.refresh}
        />
      )}
    </>
  );
}

// NOTE: The receipt button sits below the card. On a paid invoice it accepts only a receipt of this invoice.
function CheckoutContent(properties: { invoiceId: string }): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { invoiceId } = properties;
  const { read, refresh } = useInvoiceRead(invoiceId);
  const view = read ? invoicePageView(read) : undefined;
  let order = (
    <div className="pl-message" role="status">
      <Loader2 className="animate-spin" />
      {translate("loading")}
    </div>
  );
  if (view) {
    order =
      view.heading === "Invoice" ? (
        <OpenInvoice
          invoiceId={invoiceId}
          invoice={view.invoice}
          refresh={refresh}
        />
      ) : (
        <InvoiceOutcome invoiceId={invoiceId} view={view} />
      );
  }
  return (
    <>
      <div className="pl-payment ui-card" data-testid="invoice-page">
        {order}
      </div>
      <ReceiptFilePicker
        invoiceId={view?.heading === "Paid invoice" ? invoiceId : undefined}
      />
    </>
  );
}

export function InvoiceCheckoutPage(): React.JSX.Element {
  const { invoiceId = "" } = useParams();
  const { t: translate } = useTranslation("paymentLinks");
  return (
    <main className="pl-public">
      <div className="pl-checkout">
        <div className="pl-wordmark" aria-label="Arcane">
          <Arcn />
        </div>
        <CheckoutContent key={invoiceId} invoiceId={invoiceId} />
        <p className="pl-foot">
          <LockKeyhole size={14} />
          <span>{translate("privatePayment")}</span>
        </p>
      </div>
    </main>
  );
}
