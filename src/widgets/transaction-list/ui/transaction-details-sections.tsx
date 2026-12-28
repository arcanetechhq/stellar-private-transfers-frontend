import React, { type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { CatalogAssetIdentity } from "@/entities/asset";
import type { Transaction } from "@/entities/transaction";
import { FindPaidInvoice } from "@/features/invoice-receipt";
import { TransactionPaymentLink } from "@/features/needed-payment-link";
import { AssetIdentity } from "@/shared/ui/asset-identity";
import { TransactionDetailRow } from "./transaction-detail-row";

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

export function TransactionDetailsSections(properties: {
  transaction: Transaction;
  identity: CatalogAssetIdentity;
  dateLabel: string;
  timeLabel: string;
  direction: string;
  amountDisplay: string;
  feeDisplay: string;
  isIncoming: boolean;
  publicAddressDisplay: string;
  privateAddressLabel: string;
}): React.JSX.Element {
  const { t: translateTransactions } = useTranslation("transactions");
  return (
    <div className="transaction-details__tabs">
      <div className="transaction-info-stack">
        <DetailSection title={translateTransactions("details.sections.details")}>
          <TransactionDetailRow
            label={translateTransactions("tableHeaders.date")}
            value={`${properties.dateLabel}, ${properties.timeLabel}`}
          />
          <TransactionDetailRow
            label={translateTransactions("details.fields.direction")}
            value={properties.direction}
          />
          <TransactionDetailRow
            label={translateTransactions("details.fields.asset")}
            value={<AssetIdentity ticker={properties.identity.ticker} name={properties.identity.name} logoUrl={properties.identity.logoUrl} />}
          />
          <TransactionDetailRow
            label={translateTransactions("details.fields.network")}
            value={translateTransactions("details.networkLabel")}
          />
          <TransactionDetailRow
            label={translateTransactions("details.fields.amount")}
            value={properties.amountDisplay}
          />
          <TransactionDetailRow
            label={translateTransactions("details.fields.fee")}
            value={properties.feeDisplay}
          />
        </DetailSection>
        <DetailSection title={translateTransactions("details.sections.transfer")}>
          <TransactionDetailRow
            label={translateTransactions("details.fields.from")}
            value={properties.isIncoming ? properties.publicAddressDisplay : properties.privateAddressLabel}
          />
          <TransactionDetailRow
            label={translateTransactions("details.fields.to")}
            value={properties.isIncoming ? properties.privateAddressLabel : properties.publicAddressDisplay}
          />
          <TransactionDetailRow
            label={translateTransactions("details.fields.transactionId")}
            value={properties.transaction.id}
            showLink
            link={`https://stellar.expert/explorer/testnet/tx/${properties.transaction.id}`}
          />
          {properties.isIncoming ? undefined : (
            <TransactionPaymentLink
              key={properties.transaction.id}
              transactionId={properties.transaction.id}
            />
          )}
          {properties.isIncoming && properties.transaction.noteCommitment ? (
            <FindPaidInvoice
              key={properties.transaction.id}
              noteCommitment={properties.transaction.noteCommitment}
            />
          ) : undefined}
        </DetailSection>
      </div>
    </div>
  );
}
