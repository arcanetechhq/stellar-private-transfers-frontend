import { Check, Link2Off } from "lucide-react";
import React from "react";
import { useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { useReadPaymentLink } from "../model/use-read-payment-link";
import type { InvoiceReceiptPage } from "../model/private-payment-link-view";
import { useCatalogAssetIdentity } from "@/entities/asset";
import { PaymentTicket } from "@/shared/ui/payment-composer";
import Arcn from "@/shared/assets/logo-arcn";
import { shortenStellarAddress } from "@/shared/lib/shorten-stellar-address";
import "@/shared/styles/payment-links.css";

const AMOUNT_FRACTION_DIGITS = 2;

function formatReceiptAmount(amount: string): string {
  const [whole, fraction = ""] = amount.split(".");
  return (
    BigInt(whole || "0").toLocaleString("en-US") +
    "." +
    fraction.padEnd(AMOUNT_FRACTION_DIGITS, "0")
  );
}

function ReceiptDetails(properties: {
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
        label={translateLinks("receipt")}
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

function UnknownReceipt(): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  return (
    <div className="pl-confirmed pl-inactive" role="alert">
      <span>
        <Link2Off size={22} />
      </span>
      <h1 className="transfer-flow__title">{translate("missing")}</h1>
      <p>{translate("missingHint")}</p>
    </div>
  );
}

function EscrowNoteBody(properties: {
  nonce: string | undefined;
  transactionId: string | undefined;
  busy: boolean;
  receiveError: string | undefined;
  receiveNote: () => Promise<void>;
}): React.JSX.Element {
  const { t: translateTransfer } = useTranslation("transfer");
  const { t: translate } = useTranslation("invoice");
  return (
    <>
      <dl className="pl-info" data-testid="escrow-note">
        <div>
          <dt>{translate("nonce")}</dt>
          <dd>{properties.nonce}</dd>
        </div>
        <div>
          <dt>{translate("transactionId")}</dt>
          <dd>{properties.transactionId}</dd>
        </div>
      </dl>
      <button
        type="button"
        className="pl-primary"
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
  );
}

function ReceiptBody(properties: {
  view: ReturnType<typeof useReadPaymentLink>["view"];
  busy: boolean;
  receiveError: string | undefined;
  readNote: () => Promise<void>;
  receiveNote: () => Promise<void>;
}): React.JSX.Element {
  const { t: translateTransfer } = useTranslation("transfer");
  const { t: translate } = useTranslation("invoice");
  const { view } = properties;
  if (view.heading === "Receipt") {
    return (
      <>
        <div className="pl-confirmed pl-success" role="status">
          <span>
            <Check size={25} />
          </span>
          <h1>{translate("receipt")}</h1>
        </div>
        <ReceiptDetails view={view} />
      </>
    );
  }
  if (view.heading === "escrow note") {
    return (
      <EscrowNoteBody
        nonce={view.nonce}
        transactionId={view.transactionId}
        busy={properties.busy}
        receiveError={properties.receiveError}
        receiveNote={properties.receiveNote}
      />
    );
  }
  if (view.heading === "Outgoing record") {
    return (
      <dl className="pl-info" data-testid="outgoing-record">
        <div>
          <dt>{translate("accountAddress")}</dt>
          <dd>{view.accountAddress}</dd>
        </div>
        <div>
          <dt>{translate("amount")}</dt>
          <dd>{view.amount}</dd>
        </div>
      </dl>
    );
  }
  if (view.heading === "private note") {
    return (
      <pre className="sealed-private-note" data-testid="sealed-private-note">
        {view.encryptedData}
      </pre>
    );
  }
  return (
    <>
      <UnknownReceipt />
      <button
        type="button"
        className="pl-secondary"
        data-testid="read-payment-link"
        disabled={properties.busy}
        onClick={() => {
          void properties.readNote();
        }}
      >
        {translateTransfer("readPrivateNote")}
      </button>
    </>
  );
}

export function PaymentLinkPage(): React.JSX.Element {
  const { linkId = "" } = useParams();
  const paymentLink = useReadPaymentLink(linkId);
  return (
    <main className="pl-public" data-testid="payment-link-page">
      <div className="pl-checkout">
        <div className="pl-wordmark" aria-label="Arcane">
          <Arcn />
        </div>
        <div className="pl-payment ui-card">
          <ReceiptBody
            view={paymentLink.view}
            busy={paymentLink.busy}
            receiveError={paymentLink.receiveError}
            readNote={paymentLink.readNote}
            receiveNote={paymentLink.receiveNote}
          />
        </div>
      </div>
    </main>
  );
}
