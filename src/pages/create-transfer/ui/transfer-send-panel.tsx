import { Info, Loader2 } from "lucide-react";
import React from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import type { AssetWithTrustline } from "@/entities/asset";
import type { RecipientRegistryStatus } from "../model/use-recipient-registry-status";
import { formatTransferAmount } from "../lib/format-transfer-amount";
import {
  formatTransferBalanceWithTicker,
  parseTransferBalance,
} from "../lib/format-transfer-balance";
import { transferFormNotice } from "../model/transfer-form-notice";
import { TransferAssetSelect } from "./transfer-asset-select";
import { TransferRecipientControl } from "./transfer-recipient-control";
import { LinkGenerationChoiceControl } from "./link-generation-choice-control";
import { useRequiredFeeDisplay } from "@/shared/lib/protocol-fee/use-required-fee-display.js";
import { beginTxReview } from "@/shared/lib/tx-bench";

interface TransferSendPanelProperties {
  assets: AssetWithTrustline[];
  selectedToken: AssetWithTrustline | undefined;
  amount: string;
  recipient: string;
  recipientErrorKey: "invalidRecipient" | "sameAsSender" | undefined;
  recipientRegistryStatus: RecipientRegistryStatus;
  totalAmount: number;
  canContinue: boolean;
  isSubmitting: boolean;
  noteLimitAlert?: {
    title: string;
    subtitle: string;
  };
  excludeStellarAddress?: string;
  linkGeneration: boolean;
  onLinkGenerationChange: (on: boolean) => void;
  onAmountChange: (value: string) => void;
  onRecipientChange: (value: string) => void;
  onTokenSelect: (asset: AssetWithTrustline) => void;
  onMaxAmount: () => void;
  onContinue: () => void;
}

function recipientErrorMessageFromKey(
  recipientErrorKey: TransferSendPanelProperties["recipientErrorKey"],
  translate: TFunction<"transfer", undefined>,
): string | undefined {
  if (recipientErrorKey === "invalidRecipient") {
    return translate("invalidRecipientStellarAddress");
  }
  if (recipientErrorKey === "sameAsSender") {
    return translate("recipientSameAsSender");
  }
  return undefined;
}

function TransferFormNotice(properties: {
  title: string;
  description: string;
  testId?: string;
}) {
  return (
    <div
      className="transfer-privacy-notice transfer-privacy-notice--warning"
      data-testid={properties.testId}
    >
      <Info className="transfer-privacy-notice__icon" aria-hidden="true" />
      <div>
        <p className="transfer-privacy-notice__title">{properties.title}</p>
        <p className="transfer-privacy-notice__text">{properties.description}</p>
      </div>
    </div>
  );
}

function TransferPrivacyNotice({
  recipientRegistryStatus,
  linkGeneration,
  onLinkGenerationChange,
}: {
  recipientRegistryStatus: RecipientRegistryStatus;
  linkGeneration: boolean;
  onLinkGenerationChange: (on: boolean) => void;
}) {
  const transferNotice = transferFormNotice({
    linkGeneration,
    registryStatus: recipientRegistryStatus,
  });
  return (
    <>
      <LinkGenerationChoiceControl
        on={linkGeneration}
        onChange={onLinkGenerationChange}
      />
      {transferNotice ? (
        <TransferFormNotice
          title={transferNotice.title}
          description={transferNotice.description}
          testId={
            linkGeneration ? "public-transfer-warning" : undefined
          }
        />
      ) : undefined}
    </>
  );
}

export function TransferSendPanel({
  assets,
  selectedToken,
  amount,
  recipient,
  recipientErrorKey,
  recipientRegistryStatus,
  totalAmount,
  canContinue,
  isSubmitting,
  noteLimitAlert,
  excludeStellarAddress,
  linkGeneration,
  onLinkGenerationChange,
  onAmountChange,
  onRecipientChange,
  onTokenSelect,
  onMaxAmount,
  onContinue,
}: TransferSendPanelProperties): React.JSX.Element {
  const { t: translate } = useTranslation("transfer");
  const ticker = selectedToken?.assetId.toUpperCase() ?? "";
  const recipientErrorMessage = recipientErrorMessageFromKey(
    recipientErrorKey,
    translate,
  );
  const numericAmount = Number.parseFloat(amount);
  const numericBalance = parseTransferBalance(selectedToken?.balance);
  const hasAmount = Number.isFinite(numericAmount) && numericAmount > 0;
  const exceedsBalance =
    hasAmount &&
    Number.isFinite(numericBalance) &&
    numericAmount > numericBalance;
  const amountInvalid = exceedsBalance || Boolean(noteLimitAlert);
  const recipientGetsDisplay =
    `${formatTransferAmount(totalAmount)} ${ticker}`.trim();
  const feeDisplay = useRequiredFeeDisplay({
    kind: "transfer",
    amount,
    feeAsset: selectedToken?.clientContract,
    decimals: selectedToken?.decimals,
    ticker,
  });
  const availableBalanceDisplay = formatTransferBalanceWithTicker(
    selectedToken?.balance,
    ticker,
  );

  return (
    <div className="transfer-send-panel">
      <div className="send-money-card">
        <TransferRecipientControl
          recipient={recipient}
          onRecipientChange={onRecipientChange}
          excludeStellarAddress={excludeStellarAddress}
          errorMessage={recipientErrorMessage}
        />
        <TransferAssetSelect
          assets={assets}
          selectedAsset={selectedToken}
          onSelect={onTokenSelect}
        />
        <div className="send-money-amount-panel">
          <div
            className="send-money-amount-row"
            data-invalid={amountInvalid ? "true" : undefined}
          >
            <div className="send-money-amount-row__meta">
              <span>{translate("youSend")}</span>
              <span>
                {translate("availableBalance", {
                  amount: availableBalanceDisplay,
                })}
              </span>
            </div>
            <div className="send-money-amount-row__input">
              <input
                data-testid="transfer-amount"
                aria-label={translate("amount")}
                inputMode="decimal"
                placeholder="0"
                value={amount}
                onChange={(event) => onAmountChange(event.target.value)}
              />
              <span className="send-money-amount-code">{ticker}</span>
              <button
                type="button"
                className="send-money-max"
                onClick={onMaxAmount}
              >
                {translate("max")}
              </button>
            </div>
          </div>
          <div className="send-money-amount-row send-money-amount-row--output">
            <div className="send-money-amount-row__meta">
              <span>{translate("recipientGets")}</span>
            </div>
            <div className="send-money-amount-row__input">
              <span className="send-money-value">
                {hasAmount ? recipientGetsDisplay : "0"}
              </span>
            </div>
          </div>
        </div>

        {noteLimitAlert ? (
          <div className="send-money-error" role="alert">
            <p className="send-money-error__title">{noteLimitAlert.title}</p>
            <p className="send-money-error__subtitle">
              {noteLimitAlert.subtitle}
            </p>
          </div>
        ) : null}

        {hasAmount ? (
          <div className="send-money-summary-row">
            <span>{translate("fee")}</span>
            <span
              className="send-money-summary-row__value"
              data-testid="required-fee"
            >
              {feeDisplay}
            </span>
          </div>
        ) : null}

        <TransferPrivacyNotice
          recipientRegistryStatus={recipientRegistryStatus}
          linkGeneration={linkGeneration}
          onLinkGenerationChange={onLinkGenerationChange}
        />
      </div>

      <button
        type="button"
        className="send-money-continue"
        data-testid="transfer-continue"
        disabled={!canContinue || isSubmitting}
        onClick={() => {
          beginTxReview();
          onContinue();
        }}
      >
        {isSubmitting ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : null}
        {translate("continue")}
      </button>
    </div>
  );
}
