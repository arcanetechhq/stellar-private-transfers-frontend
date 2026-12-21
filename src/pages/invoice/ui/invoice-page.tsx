import React from "react";
import { useLocation, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { getInvoice, type InvoiceRead } from "@/shared/lib/invoice/invoice-api";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import {
  invoiceCreatedMode,
  invoiceShareUrl,
} from "@/shared/lib/invoice/invoice-created-mode";
import { useCatalogAssetIdentity } from "@/entities/asset";
import { AssetIdentity } from "@/shared/ui/asset-identity";
import { invoicePageView } from "../model/invoice-page-view";
import { InvoicePayPanel } from "./invoice-pay-panel";
import { InvoiceShareCard } from "./invoice-share-card";
import "@/shared/styles/invoice-page.css";
import "@/shared/styles/transfer-flow.css";

function InvoiceFields(properties: {
  asset: string;
  amount: string;
  description: string;
  addressReveal: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("invoice");
  const identity = useCatalogAssetIdentity(properties.asset);
  return (
    <dl className="invoice-fields" data-testid="invoice-fields">
      <div className="invoice-field">
        <dt>{translate("asset")}</dt>
        <dd data-testid="invoice-asset">
          <AssetIdentity
            ticker={identity.ticker}
            name={identity.name}
            logoUrl={identity.logoUrl}
          />
        </dd>
      </div>
      <div className="invoice-field">
        <dt>{translate("amount")}</dt>
        <dd data-testid="invoice-amount">{properties.amount}</dd>
      </div>
      <div className="invoice-field">
        <dt>{translate("description")}</dt>
        <dd data-testid="invoice-description">{properties.description}</dd>
      </div>
      <div
        className="invoice-field invoice-reveal-row"
        data-testid="invoice-address-reveal"
      >
        <dt>{translate("addressReveal")}</dt>
        <dd>
          <input
            type="checkbox"
            checked={properties.addressReveal}
            disabled
            readOnly
          />
        </dd>
      </div>
    </dl>
  );
}

function InvoiceFollowUp(properties: {
  unknown: boolean;
  createdMode: boolean;
  invoiceId: string;
  shareUrl: string;
  view: ReturnType<typeof invoicePageView>;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("invoice");
  if (properties.unknown || properties.view.heading !== "Invoice") {
    return undefined;
  }
  const payPanel = (
    <InvoicePayPanel
      invoiceId={properties.invoiceId}
      invoice={{
        asset: properties.view.asset,
        amount: properties.view.amount,
        description: properties.view.description,
        addressReveal: properties.view.addressReveal,
      }}
    />
  );
  if (properties.createdMode) {
    return (
      <>
        <InvoiceShareCard
          url={properties.shareUrl}
          urlLabel={translate("shareUrl")}
          urlTestId="create-invoice-share-url"
          qrTestId="invoice-share-qr"
          qrLabel={translate("shareUrl")}
          hint={translate("shareInvoiceHint")}
          cardTestId="invoice-created-share"
        />
        {payPanel}
      </>
    );
  }
  return payPanel;
}

function useInvoiceRead(invoiceId: string): InvoiceRead | undefined {
  const [read, setRead] = React.useState<InvoiceRead | undefined>();
  React.useEffect(() => {
    let cancelled = false;
    if (!invoiceId) {
      setRead({ known: false });
      return;
    }
    void (async () => {
      try {
        const result = await getInvoice({
          apiBaseUrl: getRequiredApiBaseUrl(),
          invoiceId,
        });
        if (!cancelled) {
          setRead(result);
        }
      } catch {
        if (!cancelled) {
          setRead({ known: false });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [invoiceId]);
  return read;
}

export function InvoicePage(): React.JSX.Element {
  const { invoiceId = "" } = useParams();
  const location = useLocation();
  const { t: translate } = useTranslation("invoice");
  const createdMode = invoiceCreatedMode(location.search);
  const read = useInvoiceRead(invoiceId);

  if (!read) {
    return (
      <div className="invoice-route">
        <div className="invoice-flow">
          <div
            className="send-money-card invoice-card"
            data-testid="invoice-page-loading"
          >
            <h1 className="transfer-flow__title">{translate("invoiceTitle")}</h1>
          </div>
        </div>
      </div>
    );
  }

  const view = invoicePageView(read);
  const unknown = view.heading === "Unknown invoice";
  const shareUrl = invoiceShareUrl({
    origin: globalThis.location.origin,
    invoiceId,
  });

  return (
    <div className="invoice-route">
      <div className="invoice-flow">
        <div className="send-money-card invoice-card" data-testid="invoice-page">
          <h1 className="transfer-flow__title">
            {unknown ? translate("unknownInvoice") : translate("invoiceTitle")}
          </h1>
          {view.heading === "Invoice" ? (
            <InvoiceFields
              asset={view.asset}
              amount={view.amount}
              description={view.description}
              addressReveal={view.addressReveal}
            />
          ) : undefined}
        </div>
        <InvoiceFollowUp
          unknown={unknown}
          createdMode={createdMode}
          invoiceId={invoiceId}
          shareUrl={shareUrl}
          view={view}
        />
      </div>
    </div>
  );
}
