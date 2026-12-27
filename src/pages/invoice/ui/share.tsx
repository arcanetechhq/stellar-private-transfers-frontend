import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink, FileDown, Share2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PaymentQrCode } from "@/shared/ui/payment-qr-code";
import {
  downloadPaidInvoiceReceipt,
  paymentLinkIdFromUrl,
} from "../lib/download-paid-invoice-receipt";

const FEEDBACK_MS = 2000;

export function CopyLink(properties: {
  url: string;
  fallback: () => void;
}): React.JSX.Element {
  const [copied, setCopied] = useState(false);
  const { t: translate } = useTranslation("paymentLinks");
  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [copied]);
  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(properties.url);
      setCopied(true);
    } catch {
      properties.fallback();
    }
  }
  const label = translate(copied ? "copied" : "copy");
  return (
    <button
      type="button"
      className="pl-primary"
      onClick={() => {
        void copy();
      }}
      title={label}
      aria-label={label}
      data-copied={copied}
    >
      {copied ? <Check size={17} /> : <Copy size={17} />}
      <span aria-live="polite">{label}</span>
    </button>
  );
}

function DownloadReceipt(properties: { url: string }): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const [failed, setFailed] = useState(false);
  const label = translate("downloadReceipt");
  return (
    <>
      <button
        type="button"
        className="pl-secondary"
        data-testid="invoice-receipt-download"
        title={label}
        aria-label={label}
        onClick={() => {
          try {
            downloadPaidInvoiceReceipt(paymentLinkIdFromUrl(properties.url));
            setFailed(false);
          } catch {
            setFailed(true);
          }
        }}
      >
        <FileDown size={16} />
        {label}
      </button>
      {failed ? (
        <p role="alert">{translate("receiptSaveError")}</p>
      ) : undefined}
    </>
  );
}

export function ShareLink(properties: {
  url: string;
  urlTestId: string;
  qrTestId: string;
  cardTestId: string;
  downloadReceipt?: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const field = useRef<HTMLInputElement>(null);
  const [manual, setManual] = useState(false);

  function selectUrl(): void {
    field.current?.focus();
    field.current?.select();
    setManual(true);
  }

  async function share(): Promise<void> {
    try {
      await navigator.share({
        title: translate("paymentLink"),
        text: translate("privatePayment"),
        url: properties.url,
      });
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) {
        selectUrl();
      }
    }
  }

  return (
    <div className="pl-share" data-testid={properties.cardTestId}>
      <div className="pl-qr">
        <PaymentQrCode
          value={properties.url}
          label={translate("qr")}
          testId={properties.qrTestId}
        />
      </div>
      <div className="pl-url">
        <input
          readOnly
          ref={field}
          data-testid={properties.urlTestId}
          aria-label={translate("linkLabel")}
          value={properties.url}
          onFocus={(event) => event.currentTarget.select()}
        />
        {typeof navigator.share === "function" ? (
          <button
            type="button"
            className="pl-icon"
            aria-label={translate("share")}
            title={translate("share")}
            onClick={() => {
              void share();
            }}
          >
            <Share2 size={17} />
          </button>
        ) : undefined}
      </div>
      {manual ? <p role="status">{translate("copyHelp")}</p> : undefined}
      <div className="pl-actions">
        <CopyLink url={properties.url} fallback={selectUrl} />
        <a
          href={properties.url}
          className="pl-secondary"
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink size={16} />
          {translate("open")}
        </a>
        {properties.downloadReceipt ? (
          <DownloadReceipt url={properties.url} />
        ) : undefined}
      </div>
    </div>
  );
}
