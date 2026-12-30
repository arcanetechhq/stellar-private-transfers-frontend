import React from "react";
import { TokenIcon } from "@/shared/ui/token-icon";

const STELLAR_TOKEN_ICON = "/assets/tokens/xlm.svg";

type BadgeAsset = { assetId: string; logoUrl?: string | null | undefined };

interface TransferAssetBadgeProperties {
  asset: BadgeAsset;
}

function isStellarNativeAsset(asset: BadgeAsset): boolean {
  return asset.assetId.toLowerCase() === "xlm";
}

export function TransferAssetBadge({
  asset,
}: TransferAssetBadgeProperties): React.JSX.Element {
  if (isStellarNativeAsset(asset)) {
    return (
      <span
        className="send-money-currency"
        data-asset="xlm"
        data-has-icon="true"
        aria-hidden="true"
      >
        <img src={STELLAR_TOKEN_ICON} alt="" />
      </span>
    );
  }

  return (
    <span className="send-money-currency" data-has-icon="true" aria-hidden="true">
      <TokenIcon
        ticker={asset.assetId.toUpperCase()}
        logoUrl={asset.logoUrl ?? null}
        size={40}
      />
    </span>
  );
}
