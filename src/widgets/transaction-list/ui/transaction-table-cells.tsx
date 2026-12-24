import React from "react";
import { useTranslation } from "react-i18next";
import {
  catalogAssetIdentity,
  getAssetUsdPrice,
  useCatalogAsset,
} from "@/entities/asset";
import type { Transaction } from "@/entities/transaction";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useAppSelector } from "@/store";
import { AssetRowIcon } from "@/shared/ui/asset-row-icon";
import { formatTransactionStatUsd } from "../lib/compute-transaction-stats";
import { formatTransactionTableSubtitle } from "../lib/format-transaction-table-subtitle";
import {
  getAmountPrefix,
  getAmountToneClass,
} from "../lib/transaction-display";

type TransactionDateCellProperties = {
  date: string;
};

export function TransactionDateCell({ date }: TransactionDateCellProperties) {
  const parsedDate = new Date(date);

  return (
    <div className="transaction-date-cell">
      <span className="transaction-date-cell__date">
        {parsedDate.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        })}
      </span>
      <span className="transaction-date-cell__time">
        {parsedDate.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
        })}
      </span>
    </div>
  );
}

type TransactionFromToCellProperties = {
  transaction: Transaction;
  title: string;
};

export function TransactionFromToCell({
  transaction,
  title,
}: TransactionFromToCellProperties) {
  const { t: translate } = useTranslation("transactions");
  const identity = catalogAssetIdentity({
    asset: useCatalogAsset(transaction.assetId),
    identifier: transaction.assetId,
  });
  const walletPublicKey = useAppSelector(selectWalletPublicKey);
  const assetFallback = identity.name;
  const subtitle = formatTransactionTableSubtitle({
    transaction,
    walletPublicKey,
    options: {
      privateTransferLabel: translate("privateTransferSubtitle"),
      claimCreditLabel: translate("claimCreditSubtitle"),
      assetFallback,
      pendingIncomingLabel: translate("invalidIncoming.pendingSettlement"),
      ...(transaction.invalidIncomingReason
        ? {
            invalidIncomingLabel: translate(
              `invalidIncoming.${transaction.invalidIncomingReason}`,
            ),
          }
        : {}),
    },
  });

  return (
    <div className="transaction-from-to-cell">
      <AssetRowIcon
        ticker={identity.ticker || identity.name}
        logoUrl={identity.logoUrl}
      />
      <div className="transaction-from-to-cell__copy">
        <span className="transaction-from-to-cell__title">{title}</span>
        <span className="transaction-from-to-cell__subtitle">{subtitle}</span>
      </div>
    </div>
  );
}

type TransactionActivityCellProperties = {
  transaction: Transaction;
  title: string;
};

export function TransactionActivityCell({
  transaction,
  title,
}: TransactionActivityCellProperties) {
  return (
    <div className="transaction-activity-cell">
      <TransactionFromToCell transaction={transaction} title={title} />
    </div>
  );
}

type TransactionAmountCellProperties = {
  transaction: Transaction;
};

function getAmountTone(
  transaction: Transaction,
): "positive" | "negative" | "pending" | "neutral" {
  if (transaction.status === "failed") {
    return "negative";
  }
  if (
    transaction.status === "pending" ||
    transaction.status === "processing" ||
    transaction.status === "created"
  ) {
    return "pending";
  }
  const toneClass = getAmountToneClass(transaction.type, transaction.status);
  if (toneClass.includes("success")) {
    return "positive";
  }
  if (toneClass.includes("error")) {
    return "negative";
  }
  return "neutral";
}

export function TransactionAmountCell({
  transaction,
}: TransactionAmountCellProperties) {
  const amountPrefix = getAmountPrefix(transaction.type, transaction.status);
  const tone = getAmountTone(transaction);
  const identity = catalogAssetIdentity({
    asset: useCatalogAsset(transaction.assetId),
    identifier: transaction.assetId,
  });
  const priceAssetId = identity.ticker || transaction.assetId;
  const usdAmount = transaction.amount * getAssetUsdPrice(priceAssetId);
  const ticker = identity.ticker;

  return (
    <div className="transaction-amount-cell">
      <span className="transaction-amount-cell__value" data-tone={tone}>
        {amountPrefix}
        {formatTransactionStatUsd(usdAmount)}
      </span>
      <span className="transaction-amount-cell__asset">
        {transaction.amount.toLocaleString()} {ticker}
      </span>
    </div>
  );
}
