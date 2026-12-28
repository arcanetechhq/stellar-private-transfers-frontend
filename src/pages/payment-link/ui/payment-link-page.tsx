import { Link2Off } from "lucide-react";
import React, { useState } from "react";
import { useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { useReadPaymentLink } from "../model/use-read-payment-link";
import { verifiedInvoiceReceiptView } from "../model/verified-invoice-receipt-view";
import type { InvoiceReceiptJson } from "@/shared/lib/invoice/invoice-receipt-json";
import Arcn from "@/shared/assets/logo-arcn";
import { InvoiceReceipt } from "./invoice-receipt";
import { ReceiptFilePicker } from "./receipt-file";
import "@/shared/styles/payment-links.css";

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

function UnknownLinkBody(properties: {
  busy: boolean;
  readNote: () => Promise<void>;
}): React.JSX.Element {
  const { t: translateTransfer } = useTranslation("transfer");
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

function ReceiptBody(properties: {
  view: ReturnType<typeof useReadPaymentLink>["view"];
  busy: boolean;
  receiveError: string | undefined;
  readNote: () => Promise<void>;
  receiveNote: () => Promise<void>;
  verified: InvoiceReceiptJson | undefined;
}): React.JSX.Element {
  const { t: translate } = useTranslation("invoice");
  const { t: translateLinks } = useTranslation("paymentLinks");
  const { view } = properties;
  if (properties.verified) {
    return (
      <InvoiceReceipt
        view={verifiedInvoiceReceiptView(properties.verified)}
        expiresAt={properties.verified.invoice.expiresAt}
        expiryFromFile
      />
    );
  }
  if (view.heading === "Receipt") {
    return (
      <>
        <InvoiceReceipt view={view} />
        {view.payment.status === "unchecked" ? (
          <button
            type="button"
            className="pl-secondary"
            data-testid="check-payment-again"
            disabled={properties.busy}
            onClick={() => {
              void properties.readNote();
            }}
          >
            {translateLinks("checkPaymentAgain")}
          </button>
        ) : undefined}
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
    <UnknownLinkBody busy={properties.busy} readNote={properties.readNote} />
  );
}

export function PaymentLinkPage(): React.JSX.Element {
  const { linkId = "" } = useParams();
  const paymentLink = useReadPaymentLink(linkId);
  const [verified, setVerified] = useState<InvoiceReceiptJson | undefined>();
  const showVerify = !verified && paymentLink.view.heading === "Unknown link";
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
            verified={verified}
          />
        </div>
        {showVerify ? (
          <ReceiptFilePicker paymentLinkId={linkId} onVerified={setVerified} />
        ) : undefined}
      </div>
    </main>
  );
}
