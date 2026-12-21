import React from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { catalogAssetIdentity, useCatalogAsset } from "@/entities/asset";
import { AssetRowIcon } from "@/shared/ui/asset-row-icon";
import { cn } from "@/shared/lib/cn";
import type { Transaction } from "@/entities/transaction";
import {
  resolveTransactionActivityTitle,
  getAmountToneClass,
  getAmountPrefix,
} from "../lib/transaction-display";
import { buildTransactionsPathWithSelection } from "../lib/transactions-selection-path";
import { TransactionTypeIcon } from "./transaction-type-icon";

interface RecentTransactionRowProperties {
  transaction: Transaction;
}

export function RecentTransactionRow(
  properties: RecentTransactionRowProperties,
) {
  const { transaction } = properties;
  const { t: translateTransactions } = useTranslation("transactions");
  const identity = catalogAssetIdentity({
    asset: useCatalogAsset(transaction.assetId),
    identifier: transaction.assetId,
  });
  const assetLabel = identity.name;
  const amountToneClass = getAmountToneClass(
    transaction.type,
    transaction.status,
  );
  const amountPrefix = getAmountPrefix(transaction.type, transaction.status);

  return (
    <Link
      to={buildTransactionsPathWithSelection(transaction.id)}
      className={cn(
        "flex h-[68px] items-center bg-[var(--card)] px-5 transition-colors hover:bg-[var(--surface-hover)]",
        transaction.invalidIncomingReason &&
          "border-l-2 border-l-error bg-[color-mix(in_oklab,var(--card),red_6%)]",
      )}
    >
      <div className="flex w-full items-center gap-3">
        <TransactionTypeIcon type={transaction.type} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm leading-5 font-semibold text-[var(--foreground-primary)]">
              {resolveTransactionActivityTitle(transaction, (key) =>
                translateTransactions(key),
              )}
            </p>
            <div className="flex items-center gap-1.5">
              <AssetRowIcon
                ticker={identity.ticker || identity.name}
                logoUrl={identity.logoUrl}
              />
              <span className="text-sm font-medium text-[var(--foreground-secondary)]">
                {assetLabel}
              </span>
            </div>
          </div>
          {transaction.invalidIncomingReason ? (
            <p className="text-error truncate text-xs leading-4">
              {translateTransactions(
                `invalidIncoming.${transaction.invalidIncomingReason}`,
              )}
            </p>
          ) : undefined}
        </div>
        <div className="flex-shrink-0 text-right">
          <p className={cn("text-sm leading-5 font-semibold", amountToneClass)}>
            {amountPrefix}
            {transaction.amount.toLocaleString()}
          </p>
          <p className="text-xs leading-4 text-[var(--foreground-tertiary)]">
            {new Date(transaction.date).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            })}
          </p>
        </div>
      </div>
    </Link>
  );
}
