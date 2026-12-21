import React from "react";
import { useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { useReadPaymentLink } from "../model/use-read-payment-link";
import type {
  InvoiceReceiptPage,
  OutgoingRecordPage,
} from "../model/private-payment-link-view";
import { useCatalogAssetIdentity } from "@/entities/asset";
import { AssetIdentity } from "@/shared/ui/asset-identity";
import { StatusBadge } from "@/shared/ui/status-badge";
import "@/shared/styles/invoice-page.css";
import "@/shared/styles/transfer-flow.css";

function DetailField(properties: {
  label: string;
  value: React.ReactNode;
  testId?: string;
}): React.JSX.Element {
  return (
    <div className="invoice-field">
      <dt>{properties.label}</dt>
      <dd data-testid={properties.testId}>{properties.value}</dd>
    </div>
  );
}

function AssetFieldValue(properties: { asset: string }): React.JSX.Element {
  const identity = useCatalogAssetIdentity(properties.asset);
  return (
    <AssetIdentity
      ticker={identity.ticker}
      name={identity.name}
      logoUrl={identity.logoUrl}
    />
  );
}

function OutgoingRecordDetails(properties: {
  view: OutgoingRecordPage;
}): React.JSX.Element {
  const { t: translate } = useTranslation("invoice");
  return (
    <dl className="invoice-fields" data-testid="outgoing-record">
      <DetailField
        label={translate("accountAddress")}
        value={properties.view.accountAddress}
      />
      <DetailField label={translate("amount")} value={properties.view.amount} />
      <DetailField
        label={translate("asset")}
        value={<AssetFieldValue asset={properties.view.asset} />}
      />
    </dl>
  );
}

function ReceiptDetails(properties: {
  view: InvoiceReceiptPage;
}): React.JSX.Element {
  const { t: translate } = useTranslation("invoice");
  return (
    <dl className="invoice-fields" data-testid="invoice-receipt">
      <DetailField
        label={translate("asset")}
        value={<AssetFieldValue asset={properties.view.asset} />}
        testId="receipt-asset"
      />
      <DetailField
        label={translate("amount")}
        value={properties.view.amount}
        testId="receipt-amount"
      />
      {properties.view.revealedAccountAddress ? (
        <div className="invoice-field">
          <dt>{translate("senderAddress")}</dt>
          <dd data-testid="receipt-revealed-address">
            {properties.view.revealedAccountAddress}
          </dd>
          {properties.view.addressWarning ? (
            <p data-testid="receipt-address-warning" role="status">
              {translate("addressNotConfirmed")}
            </p>
          ) : undefined}
        </div>
      ) : undefined}
    </dl>
  );
}

const PAYMENT_LINK_HEADING_KEYS: Record<string, string> = {
  "Unknown link": "unknownLink",
  Receipt: "receipt",
  "private note": "privateNote",
  "escrow note": "escrowNote",
  "Outgoing record": "outgoingRecord",
};

function paymentLinkHeading(
  heading: string,
  translate: (key: string) => string,
): string {
  const key = PAYMENT_LINK_HEADING_KEYS[heading];
  return key ? translate(key) : heading;
}

function paymentLinkSpent(
  view: ReturnType<typeof useReadPaymentLink>["view"],
): boolean {
  return (
    (view.heading === "Receipt" || view.heading === "Outgoing record") &&
    view.spent
  );
}

function PaymentLinkBody(properties: {
  view: ReturnType<typeof useReadPaymentLink>["view"];
  busy: boolean;
  receiveError: string | undefined;
  readNote: () => Promise<void>;
  receiveNote: () => Promise<void>;
}): React.JSX.Element {
  const { t: translateTransfer } = useTranslation("transfer");
  const { t: translate } = useTranslation("invoice");
  const { view } = properties;
  return (
    <>
      <div className="payment-link-heading">
        <h1 className="transfer-flow__title">
          {paymentLinkHeading(view.heading, translate)}
        </h1>
        {paymentLinkSpent(view) ? (
          <span data-testid="payment-link-spent">
            <StatusBadge variant="neutral">{translate("spent")}</StatusBadge>
          </span>
        ) : undefined}
      </div>
      {view.heading === "private note" && view.encryptedData ? (
        <pre className="sealed-private-note" data-testid="sealed-private-note">
          {view.encryptedData}
        </pre>
      ) : undefined}
      {view.heading === "Receipt" ? <ReceiptDetails view={view} /> : undefined}
      {view.heading === "escrow note" ? (
        <>
          <dl className="invoice-fields" data-testid="escrow-note">
            <DetailField label={translate("nonce")} value={view.nonce} />
            <DetailField
              label={translate("transactionId")}
              value={view.transactionId}
            />
          </dl>
          <button
            type="button"
            className="send-money-continue"
            data-testid="receive-escrow-note"
            disabled={properties.busy}
            onClick={() => {
              void properties.receiveNote();
            }}
          >
            {translateTransfer("receiveEscrowNote")}
          </button>
          {properties.receiveError ? (
            <p className="send-money-error" role="alert">
              {properties.receiveError}
            </p>
          ) : undefined}
        </>
      ) : undefined}
      {view.heading === "Outgoing record" ? (
        <OutgoingRecordDetails view={view} />
      ) : undefined}
      {view.heading === "Unknown link" ? (
        <button
          type="button"
          className="send-money-continue"
          data-testid="read-payment-link"
          disabled={properties.busy}
          onClick={() => {
            void properties.readNote();
          }}
        >
          {translateTransfer("readPrivateNote")}
        </button>
      ) : undefined}
    </>
  );
}

export function PaymentLinkPage(): React.JSX.Element {
  const { linkId = "" } = useParams();
  const paymentLink = useReadPaymentLink(linkId);
  return (
    <div className="invoice-route">
      <div className="invoice-flow">
        <div
          className="send-money-card invoice-card"
          data-testid="payment-link-page"
        >
          <PaymentLinkBody
            view={paymentLink.view}
            busy={paymentLink.busy}
            receiveError={paymentLink.receiveError}
            readNote={paymentLink.readNote}
            receiveNote={paymentLink.receiveNote}
          />
        </div>
      </div>
    </div>
  );
}
