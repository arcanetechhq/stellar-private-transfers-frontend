import React, { useEffect } from "react";
import "./transaction-details-panel.css";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCatalogAssetIdentity } from "@/entities/asset";
import type { Transaction } from "@/entities/transaction";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useAppSelector } from "@/store";
import { formatTransactionPublicAddressForDisplay } from "../lib/format-transaction-public-address-for-display";
import {
  formatTransactionDateTime,
  isIncomingType,
  isPendingStatus,
} from "../lib/transaction-details-status";
import {
  getAmountPrefix,
  getStatusLabel,
  resolveTransactionActivityTitle,
} from "../lib/transaction-display";
import { TransactionDetailsHero } from "./transaction-details-hero";
import { TransactionDetailsSections } from "./transaction-details-sections";

type TransactionDetailsPanelProperties = {
  transaction: Transaction;
  onClose: () => void;
};

export function TransactionDetailsPanel({
  transaction,
  onClose,
}: TransactionDetailsPanelProperties) {
  const { t: translateTransactions, i18n } = useTranslation("transactions");
  const identity = useCatalogAssetIdentity(transaction.assetId);
  const walletPublicKey = useAppSelector(selectWalletPublicKey);

  const { dateLabel, timeLabel } = formatTransactionDateTime(transaction.date, i18n.language);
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
  const privateAddressLabel = translateTransactions(
    "details.fields.privateAddress",
  );
  const amountPrefix = getAmountPrefix(transaction.type, transaction.status);
  const amountDisplay = `${amountPrefix}${transaction.amount.toLocaleString()} ${identity.ticker}`.trim();
  const feeDisplay = `0 ${identity.ticker}`.trim();
  const invalidIncomingLabel = transaction.invalidIncomingReason
    ? translateTransactions(
        `invalidIncoming.${transaction.invalidIncomingReason}`,
      )
    : undefined;

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }

    globalThis.addEventListener("keydown", handleKeyDown);
    return () => globalThis.removeEventListener("keydown", handleKeyDown);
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
      <TransactionDetailsHero
        transaction={transaction}
        identity={identity}
        title={title}
        amountDisplay={amountDisplay}
        statusLabel={statusLabel}
        isPending={isPending}
        isIncoming={isIncoming}
        invalidIncomingLabel={invalidIncomingLabel}
      />
      <TransactionDetailsSections
        transaction={transaction}
        identity={identity}
        dateLabel={dateLabel}
        timeLabel={timeLabel}
        direction={direction}
        amountDisplay={amountDisplay}
        feeDisplay={feeDisplay}
        isIncoming={isIncoming}
        publicAddressDisplay={publicAddressDisplay}
        privateAddressLabel={privateAddressLabel}
      />
    </section>
  );
}
