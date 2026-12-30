import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, ExternalLink, Share2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PaymentQrCode } from "@/shared/ui/payment-qr-code";
import { saveQr } from "../lib/save-qr";

const FEEDBACK_MS = 2000;

export function CopyLink(properties: {
  url: string;
  compact?: boolean;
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
      className={properties.compact ? "pl-icon" : "pl-primary"}
      onClick={() => {
        void copy();
      }}
      title={label}
      aria-label={label}
      data-copied={copied}
    >
      {copied ? <Check size={17} /> : <Copy size={17} />}
      {properties.compact ? undefined : (
        <span aria-live="polite">{label}</span>
      )}
    </button>
  );
}

function ShareQr(properties: {
  url: string;
  testId: string;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const frame = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  async function download(): Promise<void> {
    const svg = frame.current?.querySelector("svg");
    if (!svg) {
      return;
    }
    setFailed(false);
    try {
      await saveQr(svg, "Arcane-Pay-QR.png");
    } catch {
      setFailed(true);
    }
  }

  return (
    <>
      <div className="pl-qr" ref={frame}>
        <PaymentQrCode
          value={properties.url}
          label={translate("qr")}
          testId={properties.testId}
        />
        <button
          type="button"
          className="pl-icon"
          title={translate("download")}
          aria-label={translate("download")}
          onClick={() => {
            void download();
          }}
        >
          <Download size={17} />
        </button>
      </div>
      {failed ? <p role="alert">{translate("qrFailed")}</p> : undefined}
    </>
  );
}

export function ShareLink(properties: {
  url: string;
  urlTestId: string;
  qrTestId: string;
  cardTestId: string;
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
      <ShareQr url={properties.url} testId={properties.qrTestId} />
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
      </div>
    </div>
  );
}
