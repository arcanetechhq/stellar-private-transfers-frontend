import React, { type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ArrowUpRightFromSquareIcon } from "lucide-react";
import { AssetRowIcon } from "@/shared/ui/asset-row-icon";
import type { CatalogAssetIdentity } from "@/entities/asset";
import type { Transaction } from "@/entities/transaction";
import {
  resolveTransactionAmountTone,
  resolveTransactionStatusTone,
  type TransactionStatusTone,
} from "../lib/transaction-details-status";

function TransactionDetailsStatusBadge({
  tone,
  children,
}: {
  tone: TransactionStatusTone;
  children: ReactNode;
}) {
  return (
    <span className="transaction-details__status-badge" data-tone={tone}>
      <span
        className="transaction-details__status-dot"
        data-tone={tone}
        aria-hidden="true"
      />
      {children}
    </span>
  );
}

export function TransactionDetailsHero(properties: {
  transaction: Transaction;
  identity: CatalogAssetIdentity;
  title: string;
  amountDisplay: string;
  statusLabel: string;
  isPending: boolean;
  isIncoming: boolean;
  invalidIncomingLabel: string | undefined;
}): React.JSX.Element {
  const { t: translate } = useTranslation("transactionDetails");
  const explorerUrl = `https://stellar.expert/explorer/testnet/tx/${properties.transaction.id}`;
  return (
    <div className="transaction-details__hero">
      <AssetRowIcon
        ticker={properties.identity.ticker || properties.identity.name}
        logoUrl={properties.identity.logoUrl}
      />
      <div className="transaction-details__hero-copy">
        <h2 className="transaction-details__title">{properties.title}</h2>
      </div>
      <p
        className="transaction-details__amount"
        data-tone={resolveTransactionAmountTone({
          status: properties.transaction.status,
          isPending: properties.isPending,
          isIncoming: properties.isIncoming,
        })}
      >
        {properties.amountDisplay}
      </p>
      <div className="transaction-details__meta">
        <TransactionDetailsStatusBadge
          tone={resolveTransactionStatusTone(properties.transaction.status)}
        >
          {properties.statusLabel}
        </TransactionDetailsStatusBadge>
        {properties.invalidIncomingLabel ? (
          <p className="transaction-details__invalid-reason text-error text-sm">
            {properties.invalidIncomingLabel}
          </p>
        ) : undefined}
        <button
          type="button"
          aria-label={translate("openInStellarExpert")}
          className="transaction-detail-row__copy"
          onClick={() => globalThis.open(explorerUrl, "_blank")}
        >
          <ArrowUpRightFromSquareIcon />
        </button>
      </div>
    </div>
  );
}
