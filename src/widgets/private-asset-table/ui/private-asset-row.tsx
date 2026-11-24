import React from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import type { AggregatedPrivateAssetRow } from "@/entities/coin";
import { blendAnnualPercent } from "@/shared/config/blend-placement";
import { AssetRowIcon } from "@/shared/ui/asset-row-icon";
import {
  formatAggregatedBalance,
  formatUsdAmount,
} from "../lib/format-asset-balance-amount";
import {
  privateAssetRowAmount,
  privateAssetRowPath,
} from "../lib/private-asset-row-holding";

type PrivateAssetRowProperties = {
  row: AggregatedPrivateAssetRow;
  assetName: string;
  logoUrl?: string | null;
  usdAmount: number;
  interestDepositUnderlying?: number;
  hasRemainingInterestDeposit?: boolean;
};

export function PrivateAssetRow({
  row,
  assetName,
  logoUrl,
  usdAmount,
  interestDepositUnderlying = 0,
  hasRemainingInterestDeposit = false,
}: PrivateAssetRowProperties) {
  const navigate = useNavigate();
  const { t: translate } = useTranslation("assets");
  const ticker = row.assetId.toUpperCase();
  const percent = blendAnnualPercent(row.assetId);
  const amount = privateAssetRowAmount({
    assetId: row.assetId,
    noteBalance: row.totalAmountDisplay,
    interestDepositUnderlying,
  });
  const openPath = privateAssetRowPath({
    assetId: row.assetId,
    noteBalance: amount,
    hasRemainingInterestDeposit,
  });

  function handleOpen() {
    navigate(openPath);
  }

  function handleRate() {
    navigate(`/place?assetId=${encodeURIComponent(row.assetId)}`);
  }

  return (
    <div
      className={
        percent
          ? "asset-balance-row asset-balance-row--rated"
          : "asset-balance-row"
      }
      data-testid="private-asset-row"
      data-asset={ticker}
      data-amount={String(amount)}
    >
      <button
        type="button"
        className="asset-balance-row__open"
        aria-label={translate("privateAssets.sendAsset", { asset: ticker })}
        data-open={openPath}
        onClick={handleOpen}
      >
        <AssetRowIcon ticker={ticker} logoUrl={logoUrl} />
        <span className="asset-balance-row__identity">
          <span className="asset-balance-row__title">
            <span className="asset-balance-row__code">{ticker}</span>
            <span className="asset-balance-row__badge">
              {translate("privateAssets.networkStellar")}
            </span>
          </span>
          <span className="asset-balance-row__name">{assetName}</span>
        </span>
        <span className="asset-balance-row__amount">
          <span className="asset-balance-row__balance">
            {formatAggregatedBalance(amount)} {ticker}
          </span>
          <span className="asset-balance-row__fiat">
            ${formatUsdAmount(usdAmount)}
          </span>
        </span>
      </button>
      {percent ? (
        <button
          type="button"
          className="blend-rate"
          data-testid="blend-rate"
          data-percent={percent}
          onClick={handleRate}
        >
          {translate("privateAssets.rate", { percent })}
        </button>
      ) : undefined}
    </div>
  );
}
