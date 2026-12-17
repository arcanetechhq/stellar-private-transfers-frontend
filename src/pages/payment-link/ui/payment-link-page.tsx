import React from "react";
import { useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { useReadPaymentLink } from "../model/use-read-payment-link";
import type {
  InvoiceReceiptPage,
  OutgoingRecordPage,
} from "../model/private-payment-link-view";

function OutgoingRecordDetails(properties: {
  view: OutgoingRecordPage;
}): React.JSX.Element {
  const rows = [
    ["Account address", properties.view.accountAddress],
    ["Amount", properties.view.amount],
    ["Asset", properties.view.asset],
    ["Note kind", properties.view.noteKind],
    ["Nullifier presence", properties.view.nullifierPresence],
  ] as const;
  return (
    <div className="send-review-details" data-testid="outgoing-record">
      {rows.map(([label, value]) => (
        <div className="send-review-detail-row" key={label}>
          <span>{label}</span>
          <span>{value}</span>
        </div>
      ))}
    </div>
  );
}

function ReceiptDetails(properties: {
  view: InvoiceReceiptPage;
}): React.JSX.Element {
  return (
    <dl data-testid="invoice-receipt">
      <div>
        <dt>Asset</dt>
        <dd data-testid="receipt-asset">{properties.view.asset}</dd>
      </div>
      <div>
        <dt>Amount</dt>
        <dd data-testid="receipt-amount">{properties.view.amount}</dd>
      </div>
      {properties.view.revealedAccountAddress ? (
        <div>
          <dt>Account address</dt>
          <dd data-testid="receipt-revealed-address">
            {properties.view.revealedAccountAddress}
          </dd>
          {properties.view.addressWarning ? (
            <p data-testid="receipt-address-warning" role="status">
              Address is not confirmed
            </p>
          ) : undefined}
        </div>
      ) : undefined}
    </dl>
  );
}

export function PaymentLinkPage(): React.JSX.Element {
  const { linkId = "" } = useParams();
  const { t: translate } = useTranslation("transfer");
  const { view, busy, receiveError, readNote, receiveNote } =
    useReadPaymentLink(linkId);
  const unknown = view.heading === "Unknown link";
  const isReceipt = view.heading === "Receipt";
  const showRead = unknown;
  const showReceive = view.heading === "escrow note";

  return (
    <div className="workspace__inner">
      <div className="send-money-card" data-testid="payment-link-page">
        <h1 className="transfer-flow__title">{view.heading}</h1>
        {view.heading === "private note" && view.encryptedData ? (
          <pre className="sealed-private-note" data-testid="sealed-private-note">
            {view.encryptedData}
          </pre>
        ) : undefined}
        {isReceipt ? <ReceiptDetails view={view} /> : undefined}
        {view.heading === "escrow note" ? (
          <>
            <dl data-testid="escrow-note">
              <div>
                <dt>nonce</dt>
                <dd>{view.nonce}</dd>
              </div>
              <div>
                <dt>transaction id</dt>
                <dd>{view.transactionId}</dd>
              </div>
            </dl>
            {showReceive ? (
              <button
                type="button"
                className="send-money-continue"
                data-testid="receive-escrow-note"
                disabled={busy}
                onClick={() => {
                  void receiveNote();
                }}
              >
                {translate("receiveEscrowNote")}
              </button>
            ) : undefined}
            {receiveError ? (
              <p className="send-money-error" role="alert">
                {receiveError}
              </p>
            ) : undefined}
          </>
        ) : undefined}
        {view.heading === "Outgoing record" ? (
          <OutgoingRecordDetails view={view} />
        ) : undefined}
        {showRead ? (
          <button
            type="button"
            className="send-money-continue"
            data-testid="read-payment-link"
            disabled={busy}
            onClick={() => {
              void readNote();
            }}
          >
            {translate("readPrivateNote")}
          </button>
        ) : undefined}
      </div>
    </div>
  );
}
