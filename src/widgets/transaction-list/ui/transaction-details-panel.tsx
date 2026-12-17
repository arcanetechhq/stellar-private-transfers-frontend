import { useEffect, type ReactNode } from "react";
import "./transaction-details-panel.css";
import { ArrowUpRightFromSquareIcon, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAssetLookup } from "@/entities/asset";
import type { Transaction } from "@/entities/transaction";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useAppSelector } from "@/store";
import { AssetRowIcon } from "@/shared/ui/asset-row-icon";
import { formatTransactionPublicAddressForDisplay } from "../lib/format-transaction-public-address-for-display";
import {
  getAmountPrefix,
  getStatusLabel,
  resolveTransactionActivityTitle,
} from "../lib/transaction-display";
import { IncomingInvoicePaymentLinks } from "./incoming-invoice-payment-links";
import { TransactionDetailRow } from "./transaction-detail-row";

type TransactionDetailsPanelProperties = {
  transaction: Transaction;
  onClose: () => void;
};

function isIncomingType(type: Transaction["type"]): boolean {
  return type === "received" || type === "deposit" || type === "claim";
}

function isPendingStatus(status: Transaction["status"]): boolean {
  return (
    status === "pending" ||
    status === "processing" ||
    status === "created"
  );
}

function formatTransactionDateTime(dateRaw: string): {
  dateLabel: string;
  timeLabel: string;
} {
  const parsed = new Date(dateRaw);
  return {
    dateLabel: parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
    timeLabel: parsed.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

type TransactionStatusTone = "positive" | "warning" | "danger" | "accent" | "neutral";

function resolveTransactionStatusTone(
  status: Transaction["status"],
): TransactionStatusTone {
  switch (status) {
    case "completed": {
      return "positive";
    }
    case "pending":
    case "processing":
    case "created": {
      return "warning";
    }
    case "failed": {
      return "danger";
    }
    default: {
      return "neutral";
    }
  }
}

function TransactionDetailsStatusBadge({
  tone,
  children,
}: {
  tone: TransactionStatusTone;
  children: ReactNode;
}) {
  return (
    <span className="transaction-details__status-badge" data-tone={tone}>
      <span className="transaction-details__status-dot" data-tone={tone} aria-hidden="true" />
      {children}
    </span>
  );
}

function DetailSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="transaction-info-section">
      <h3 className="transaction-info-section__title">{title}</h3>
      <div className="transaction-info-section__rows">{children}</div>
    </section>
  );
}

export function TransactionDetailsPanel({
  transaction,
  onClose,
}: TransactionDetailsPanelProperties) {
  const { t: translateTransactions } = useTranslation("transactions");
  const assetMap = useAssetLookup();
  const asset = assetMap.get(transaction.assetId);
  const walletPublicKey = useAppSelector(selectWalletPublicKey);

  const { dateLabel, timeLabel } = formatTransactionDateTime(transaction.date);
  const isIncoming = isIncomingType(transaction.type);
  const isPending = isPendingStatus(transaction.status);
  const direction = isIncoming
    ? translateTransactions("details.directionIncoming")
    : translateTransactions("details.directionOutgoing");
  const statusLabel = getStatusLabel(transaction.status, (key) =>
    translateTransactions(key),
  );
  const title = resolveTransactionActivityTitle(transaction, (key) =>
    translateTransactions(key),
  );
  const publicAddressDisplay = formatTransactionPublicAddressForDisplay(
    transaction,
    walletPublicKey,
  );
  const privateAddressLabel = translateTransactions("details.fields.privateAddress");
  const amountPrefix = getAmountPrefix(transaction.type, transaction.status);
  const ticker = transaction.assetId.toUpperCase();
  const amountDisplay = `${amountPrefix}${transaction.amount.toLocaleString()} ${ticker}`;
  const feeDisplay = `0 ${ticker}`;

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <section className="transaction-details ui-card">
      <button
        type="button"
        className="ui-icon-button transaction-details__close"
        aria-label={translateTransactions("details.close")}
        onClick={onClose}
      >
        <X aria-hidden="true" size={16} strokeWidth={1.7} />
      </button>

      <div className="transaction-details__hero">
        <AssetRowIcon
          ticker={transaction.assetId.toUpperCase()}
          logoUrl={asset?.logoUrl}
        />
        <div className="transaction-details__hero-copy">
          <h2 className="transaction-details__title">{title}</h2>
        </div>
        <p
          className="transaction-details__amount"
          data-tone={
            transaction.status === "failed"
              ? "danger"
              : isPending
                ? "warning"
                : isIncoming
                  ? "positive"
                  : "danger"
          }
        >
          {amountDisplay}
        </p>
        <div className="transaction-details__meta">
          <TransactionDetailsStatusBadge tone={resolveTransactionStatusTone(transaction.status)}>
            {statusLabel}
          </TransactionDetailsStatusBadge>
          {transaction.invalidIncomingReason ? (
            <p className="transaction-details__invalid-reason text-error text-sm">
              {translateTransactions(
                `invalidIncoming.${transaction.invalidIncomingReason}`,
              )}
            </p>
          ) : null}
          <button 
            type="button"
            aria-label={`View on Stellar Explorer`}
            className="transaction-detail-row__copy"
            onClick={() => window.open(`https://stellar.expert/explorer/testnet/tx/${transaction.id}`, "_blank")}
          >
            <ArrowUpRightFromSquareIcon/>
          </button>
        </div>
      </div>

      <div className="transaction-details__tabs">
        <div className="transaction-info-stack">
          <DetailSection title={translateTransactions("details.sections.details")}>
            <TransactionDetailRow
              label={translateTransactions("tableHeaders.date")}
              value={`${dateLabel}, ${timeLabel}`}
            />
            <TransactionDetailRow
              label={translateTransactions("details.fields.direction")}
              value={direction}
            />
            <TransactionDetailRow
              label={translateTransactions("details.fields.asset")}
              value={transaction.assetId.toUpperCase()}
              // value={`${transaction.assetId.toUpperCase()} · ${asset?.name ?? transaction.assetId}`}
            />
            <TransactionDetailRow
              label={translateTransactions("details.fields.network")}
              value={translateTransactions("details.networkLabel")}
            />
            <TransactionDetailRow
              label={translateTransactions("details.fields.amount")}
              value={amountDisplay}
            />
            <TransactionDetailRow
              label={translateTransactions("details.fields.fee")}
              value={feeDisplay}
            />
          </DetailSection>
          <DetailSection title={translateTransactions("details.sections.transfer")}>
            <TransactionDetailRow
              label={translateTransactions("details.fields.from")}
              value={
                isIncoming
                  ? publicAddressDisplay
                  : privateAddressLabel
              }
            />
            <TransactionDetailRow
              label={translateTransactions("details.fields.to")}
              value={
                isIncoming
                  ? privateAddressLabel
                  : publicAddressDisplay
              }
            />
            <TransactionDetailRow
              label={translateTransactions("details.fields.transactionId")}
              value={transaction.id}
              showLink
              link={`https://stellar.expert/explorer/testnet/tx/${transaction.id}`}
            />
            {transaction.invoicePayment ? (
              <IncomingInvoicePaymentLinks
                invoicePayment={transaction.invoicePayment}
              />
            ) : undefined}
          </DetailSection>
        </div>
      </div>
    </section>
  );
}
