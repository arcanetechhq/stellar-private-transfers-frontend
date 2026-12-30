import React, { useState } from "react";
import { ArrowRight, Loader2, LockKeyhole } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useParams } from "react-router";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useCatalogAssetIdentity } from "@/entities/asset";
import {
  formatInvoiceExpiry,
  type InvoiceStatus,
  type KnownInvoice,
} from "@/entities/invoice";
import { CancelInvoice } from "@/features/cancel-invoice";
import {
  connectFreighterWallet,
  isWalletPickerUiEnabled,
  useStellarWalletModal,
} from "@/features/stellar-wallet-connect";
import Arcn from "@/shared/assets/logo-arcn";
import { invoicePageView } from "../model/invoice-page-view";
import { useInvoiceRead } from "../lib/use-invoice-read";
import { FrozenReveal } from "./frozen-reveal";
import { InvoiceOutcome } from "./invoice-outcome";
import { PaymentSummary } from "./summary";
import "@/shared/styles/payment-links.css";

function ContinuePayment(properties: { invoiceId: string }): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const dispatch = useAppDispatch();
  const connected = Boolean(useAppSelector(selectWalletPublicKey));
  const { openPicker } = useStellarWalletModal();
  const { hash } = useLocation();
  const [connecting, setConnecting] = useState(false);
  if (!connected) {
    return (
      <button
        type="button"
        className="pl-primary"
        disabled={connecting}
        onClick={() => {
          if (isWalletPickerUiEnabled) {
            openPicker();
            return;
          }
          setConnecting(true);
          void connectFreighterWallet(dispatch).finally(() => {
            setConnecting(false);
          });
        }}
      >
        {connecting ? (
          <Loader2 className="animate-spin" size={18} />
        ) : undefined}
        {translate("connectToPay")}
      </button>
    );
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
    <div className="pl-message" role="status" data-testid="invoice-in-progress">
      <Loader2 className="animate-spin" />
      {translate(`${text}.title`)}
    </div>
  );
}

function CheckoutAction(properties: {
  invoiceId: string;
  invoice: KnownInvoice;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const wallet = useAppSelector(selectWalletPublicKey)?.trim();
  const { status, accountAddress } = properties.invoice;
  if (status !== "free") {
    return <PaymentInProgress status={status} />;
  }
  if (wallet === accountAddress) {
    return <p className="pl-message">{translate("ownInvoice")}</p>;
  }
  return <ContinuePayment invoiceId={properties.invoiceId} />;
}

function CheckoutOrder(properties: { invoiceId: string }): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { read, refresh } = useInvoiceRead(properties.invoiceId);
  const identity = useCatalogAssetIdentity(read?.known ? read.asset : "");
  if (!read) {
    return (
      <div className="pl-message" role="status">
        <Loader2 className="animate-spin" />
        {translate("loading")}
      </div>
    );
  }
  const view = invoicePageView(read);
  if (view.heading !== "Invoice") {
    return <InvoiceOutcome invoiceId={properties.invoiceId} view={view} />;
  }
  const { invoice } = view;
  const expiry = invoice.expiresAt
    ? formatInvoiceExpiry(invoice.expiresAt)
    : translate("noExpiry");
  return (
    <>
      <PaymentSummary
        amount={invoice.amount}
        assetId={identity.ticker || invoice.asset}
        note={invoice.description}
        recipient=""
        noteTestId="invoice-description"
      />
      <dl className="pl-info">
        <div>
          <dt>{translate("expiry")}</dt>
          <dd data-testid="invoice-expires">{expiry}</dd>
        </div>
      </dl>
      <FrozenReveal addressReveal={invoice.addressReveal} />
      <CheckoutAction invoiceId={properties.invoiceId} invoice={invoice} />
      {invoice.status === "submitting" ? undefined : (
        <CancelInvoice
          invoiceId={properties.invoiceId}
          payeeAccountAddress={invoice.accountAddress}
          refresh={refresh}
        />
      )}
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
        <div className="pl-payment ui-card" data-testid="invoice-page">
          <CheckoutOrder key={invoiceId} invoiceId={invoiceId} />
        </div>
        <p className="pl-foot">
          <LockKeyhole size={14} />
          <span>{translate("privatePayment")}</span>
        </p>
      </div>
    </main>
  );
}
