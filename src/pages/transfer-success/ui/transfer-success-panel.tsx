import React from "react";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useLocation } from "react-router";
import { readInvoiceReturn } from "@/shared/lib/invoice-return";
import type {
  TransferSuccessFlow,
  TransferSuccessViewModel,
} from "../lib/build-transfer-success-view";
import { AssetIdentity } from "@/shared/ui/asset-identity";
import { shortenStellarAddress } from "@/shared/lib/shorten-stellar-address";
import { buildTransactionsPathWithSelection } from "@/widgets/transaction-list";

const SOURCE_WALLET_PREFIX_LENGTH = 4;
const SOURCE_WALLET_SUFFIX_LENGTH = 3;

interface TransferSuccessDetailRowProperties {
  label: string;
  value: React.ReactNode;
  title?: string;
  testId?: string;
}

function TransferSuccessDetailRow({
  label,
  value,
  title,
  testId,
}: TransferSuccessDetailRowProperties): React.JSX.Element {
  return (
    <div className="private-deposit-success-card__detail">
      <span>{label}</span>
      <strong title={title} data-testid={testId}>
        {value}
      </strong>
    </div>
  );
}

interface TransferSuccessPanelProperties {
  view: TransferSuccessViewModel;
  sourceWallet: string | undefined;
}

function resolveHeroTitleKey(flow: TransferSuccessFlow): string {
  if (flow === "deposit") {
    return "successTitle";
  }
  if (flow === "withdrawal") {
    return "successWithdrawalTitle";
  }
  return "success.title";
}

function resolveDescriptionKey(flow: TransferSuccessFlow): string {
  if (flow === "deposit") {
    return "successDescription";
  }
  if (flow === "withdrawal") {
    return "successWithdrawalDescription";
  }
  return "success.subtitle";
}

function TransferSuccessDetails(properties: {
  view: TransferSuccessViewModel;
  sourceWallet: string | undefined;
}): React.JSX.Element {
  const { t: translateDeposit } = useTranslation("deposit");
  const { t: translateTransfer } = useTranslation("transfer");
  const isDepositFlow = properties.view.flow === "deposit";
  const sourceWalletDisplay = properties.sourceWallet ?? "—";
  return (
    <div
      className="private-deposit-success-card__details"
      aria-label={translateTransfer("success.detailsLabel")}
    >
      <TransferSuccessDetailRow
        label={translateTransfer("success.transferAmount")}
        value={properties.view.amountWithTicker}
      />
      <TransferSuccessDetailRow
        label={translateTransfer("success.asset")}
        value={
          <AssetIdentity
            ticker={properties.view.ticker}
            name={properties.view.assetName}
            logoUrl={properties.view.logoUrl}
          />
        }
      />
      {isDepositFlow ? (
        <>
          <TransferSuccessDetailRow
            label={translateDeposit("successDetailNetwork")}
            value={translateDeposit("successDetailNetworkName")}
          />
          <TransferSuccessDetailRow
            label={translateDeposit("successDetailSourceWallet")}
            value={shortenStellarAddress(
              sourceWalletDisplay,
              SOURCE_WALLET_PREFIX_LENGTH,
              SOURCE_WALLET_SUFFIX_LENGTH,
            )}
            title={properties.sourceWallet}
          />
          <TransferSuccessDetailRow
            label={translateTransfer("success.transactionId")}
            value={properties.view.transactionIdShort}
            title={properties.view.fullTransactionId}
            testId="tx-hash"
          />
        </>
      ) : (
        <>
          <TransferSuccessDetailRow
            label={translateTransfer("success.time")}
            value={properties.view.formattedTime}
          />
          <TransferSuccessDetailRow
            label={translateTransfer("success.transactionId")}
            value={properties.view.transactionIdShort}
            title={properties.view.fullTransactionId}
            testId="tx-hash"
          />
          <TransferSuccessDetailRow
            label={translateTransfer("success.status")}
            value={translateTransfer("success.statusCompleted")}
          />
        </>
      )}
    </div>
  );
}

function TransferSuccessActions(properties: {
  isDepositFlow: boolean;
  showActions: boolean;
  transactionId: string;
}): React.JSX.Element {
  const navigate = useNavigate();
  const { t: translateDeposit } = useTranslation("deposit");
  const { t: translateTransfer } = useTranslation("transfer");
  const safeTransactionId = encodeURIComponent(properties.transactionId);
  const { t: translateLinks } = useTranslation("paymentLinks");
  const invoiceReturn = readInvoiceReturn(useLocation().state);
  const soloPrimary = !properties.isDepositFlow && !properties.showActions;
  return (
    <div className="private-deposit-success-card__actions">
      {properties.isDepositFlow && !invoiceReturn ? (
        <button
          type="button"
          className="private-deposit-success-card__button private-deposit-success-card__button--secondary"
          onClick={() => navigate("/deposit")}
        >
          {translateDeposit("depositAgain")}
        </button>
      ) : undefined}
      {!properties.isDepositFlow && properties.showActions ? (
        <Link
          to={buildTransactionsPathWithSelection(safeTransactionId)}
          className="private-deposit-success-card__button private-deposit-success-card__button--secondary"
        >
          {translateTransfer("success.openDetails")}
        </Link>
      ) : undefined}
      <button
        type="button"
        className={`private-deposit-success-card__button private-deposit-success-card__button--${
          invoiceReturn ? "secondary" : "primary"
        }${soloPrimary ? " private-deposit-success-card__button--solo" : ""}`}
        onClick={() => navigate("/")}
      >
        {translateTransfer("success.done")}
      </button>
      {invoiceReturn ? (
        <Link
          to={invoiceReturn}
          className="private-deposit-success-card__button private-deposit-success-card__button--primary"
          data-testid="deposit-back-to-invoice"
        >
          {translateLinks("backToInvoice")}
        </Link>
      ) : undefined}
    </div>
  );
}

export function TransferSuccessPanel({
  view,
  sourceWallet,
}: TransferSuccessPanelProperties): React.JSX.Element {
  const { t: translateDeposit } = useTranslation("deposit");
  const { t: translateTransfer } = useTranslation("transfer");
  const isDepositFlow = view.flow === "deposit";
  const heroTitle = isDepositFlow
    ? translateDeposit(resolveHeroTitleKey(view.flow))
    : translateTransfer(resolveHeroTitleKey(view.flow));
  const description = isDepositFlow
    ? translateDeposit(resolveDescriptionKey(view.flow), {
        amount: view.amountDisplay,
        asset: view.ticker,
      })
    : translateTransfer(resolveDescriptionKey(view.flow));

  return (
    <div
      className="private-deposit-success-card"
      role="status"
      aria-live="polite"
    >
      <div className="private-deposit-success-card__hero">
        <span
          className="private-deposit-success-card__icon"
          aria-hidden="true"
        >
          <Check size={34} strokeWidth={1.8} />
        </span>
        <span className="private-deposit-success-card__copy">
          <h3 className="private-deposit-success-card__heading">
            {heroTitle}
          </h3>
          <p className="private-deposit-success-card__description">
            {description}
          </p>
        </span>
      </div>
      <TransferSuccessDetails view={view} sourceWallet={sourceWallet} />
      <TransferSuccessActions
        isDepositFlow={isDepositFlow}
        showActions={view.showActions}
        transactionId={view.txId}
      />
    </div>
  );
}
