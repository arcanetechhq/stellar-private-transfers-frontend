import React, { type MouseEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ArrowUpRightFromSquareIcon, Copy } from "lucide-react";

type TransactionDetailRowProperties = {
  label: string;
  value: ReactNode;
  copyValue?: string;
  link?: string;
  copyable?: boolean;
  showLink?: boolean;
};

export function TransactionDetailRow({
  label,
  value,
  copyValue,
  link,
  copyable = false,
  showLink = false,
}: TransactionDetailRowProperties) {
  const { t: translate } = useTranslation("transactionDetails");
  const clipboardValue =
    copyValue ?? (typeof value === "string" ? value : "");
  function handleCopy(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (clipboardValue === "") {
      return;
    }
    void navigator.clipboard?.writeText(clipboardValue);
  }

  return (
    <div className="transaction-detail-row">
      <span className="transaction-detail-row__label">{label}</span>
      <span className="transaction-detail-row__value">
        <span className="transaction-detail-row__text">{value}</span>
        {copyable && clipboardValue !== "" ? (
          <button
            type="button"
            className="transaction-detail-row__copy"
            aria-label={translate("copyField", { label })}
            onClick={handleCopy}
          >
            <Copy aria-hidden="true" />
          </button>
        ) : undefined}
        {showLink && link ? (
          <button
            type="button"
            className="transaction-detail-row__copy"
            aria-label={translate("openInStellarExpert")}
            onClick={() => globalThis.open(link, "_blank")}
          >
            <ArrowUpRightFromSquareIcon aria-hidden="true" />
          </button>
        ) : undefined}
      </span>
    </div>
  );
}
