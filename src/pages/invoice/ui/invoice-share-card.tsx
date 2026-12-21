import { Copy } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { useCopy } from "@/shared/hooks";
import { PaymentQrCode } from "@/shared/ui/payment-qr-code";

type InvoiceShareCardProperties = {
  url: string;
  urlLabel: string;
  urlTestId: string;
  qrTestId: string;
  qrLabel: string;
  hint?: string;
  cardTestId: string;
  children?: React.ReactNode;
};

export function InvoiceShareCard({
  url,
  urlLabel,
  urlTestId,
  qrTestId,
  qrLabel,
  hint,
  cardTestId,
  children,
}: InvoiceShareCardProperties): React.JSX.Element {
  const { t: translate } = useTranslation("invoice");
  const { handleCopy, copied } = useCopy(url);

  return (
    <div className="send-money-card invoice-share-card" data-testid={cardTestId}>
      {hint ? <p className="invoice-share-card__hint">{hint}</p> : undefined}
      <div className="invoice-share-field">
        <span className="invoice-field__label">{urlLabel}</span>
        <div className="invoice-share-row">
          <input
            data-testid={urlTestId}
            readOnly
            value={url}
            spellCheck={false}
          />
          <button
            type="button"
            className="invoice-copy-button"
            data-testid={`${urlTestId}-copy`}
            disabled={!url}
            onClick={() => {
              void handleCopy();
            }}
          >
            <Copy size={18} strokeWidth={1.8} />
            <span>{copied ? translate("copied") : translate("copy")}</span>
          </button>
        </div>
      </div>
      <hr className="invoice-share-divider" />
      <div className="invoice-share-qr">
        <PaymentQrCode value={url} label={qrLabel} testId={qrTestId} />
      </div>
      {children}
    </div>
  );
}
