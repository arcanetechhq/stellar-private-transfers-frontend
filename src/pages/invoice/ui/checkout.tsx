import React, { useState } from "react";
import { ArrowRight, Link2Off, Loader2, LockKeyhole } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useCatalogAssetIdentity } from "@/entities/asset";
import {
  connectFreighterWallet,
  isWalletPickerUiEnabled,
  useStellarWalletModal,
} from "@/features/stellar-wallet-connect";
import Arcn from "@/shared/assets/logo-arcn";
import { invoicePageView } from "../model/invoice-page-view";
import { useInvoiceRead } from "../lib/use-invoice-read";
import { PaymentSummary } from "./summary";
import "@/shared/styles/payment-links.css";

function FrozenReveal(properties: {
  addressReveal: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  return (
    <label className="pl-reveal" data-testid="invoice-address-reveal">
      <input
        type="checkbox"
        checked={properties.addressReveal}
        disabled
        readOnly
      />
      <span>{translate("addressReveal")}</span>
    </label>
  );
}

function ContinuePayment(properties: { invoiceId: string }): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const dispatch = useAppDispatch();
  const connected = Boolean(useAppSelector(selectWalletPublicKey));
  const { openPicker } = useStellarWalletModal();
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
      to={"/pay/" + properties.invoiceId + "/confirm"}
      className="pl-primary"
      data-testid="invoice-pay-continue"
    >
      {translate("continue")}
      <ArrowRight size={18} />
    </Link>
  );
}

function UnavailableInvoice(): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  return (
    <div
      className="pl-confirmed pl-inactive"
      role="alert"
      data-testid="invoice-page"
    >
      <span>
        <Link2Off size={22} />
      </span>
      <h1>{translate("missing")}</h1>
      <p>{translate("missingHint")}</p>
    </div>
  );
}

function CheckoutOrder(properties: { invoiceId: string }): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const read = useInvoiceRead(properties.invoiceId);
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
    return <UnavailableInvoice />;
  }
  return (
    <>
      <PaymentSummary
        amount={view.amount}
        assetId={identity.ticker || view.asset}
        note={view.description}
        recipient=""
        noteTestId="invoice-description"
      />
      <FrozenReveal addressReveal={view.addressReveal} />
      <ContinuePayment invoiceId={properties.invoiceId} />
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
          <CheckoutOrder invoiceId={invoiceId} />
        </div>
        <p className="pl-foot">
          <LockKeyhole size={14} />
          <span>{translate("privatePayment")}</span>
        </p>
      </div>
    </main>
  );
}
