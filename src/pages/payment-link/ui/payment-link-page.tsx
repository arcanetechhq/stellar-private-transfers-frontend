import React from "react";
import { useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { useReadPaymentLink } from "../model/use-read-payment-link";

export function PaymentLinkPage(): React.JSX.Element {
  const { linkId = "" } = useParams();
  const { t: translate } = useTranslation("transfer");
  const { view, busy, receiveError, readNote, receiveNote } =
    useReadPaymentLink(linkId);
  const unknown = view.heading === "Unknown link";

  return (
    <div className="workspace__inner">
      <div className="send-money-card" data-testid="payment-link-page">
        <h1 className="transfer-flow__title">{view.heading}</h1>
        {view.encryptedData ? (
          <pre className="sealed-private-note" data-testid="sealed-private-note">
            {view.encryptedData}
          </pre>
        ) : undefined}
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
            {receiveError ? (
              <p className="send-money-error" role="alert">
                {receiveError}
              </p>
            ) : undefined}
          </>
        ) : undefined}
        {unknown ? (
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
