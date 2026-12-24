import React from "react";
import { TokenIcon } from "@/shared/ui/token-icon";

const STELLAR_TOKEN_ICON = "/assets/tokens/xlm.svg";
const TOKEN_ICON_SIZE = 40;

type TransferAsset = { assetId: string; logoUrl?: string | null };

const currencyNames = new Map([
  ["XLM", "Stellar"],
  ["USDC", "Circle USD"],
  ["USDT", "Tether USD"],
]);

export function currency(asset: TransferAsset & { name?: string }): {
  assetId: string;
  logoUrl?: string | null;
  name: string;
} {
  const code = asset.assetId.toUpperCase();
  const brand = currencyNames.get(code);
  const description = asset.name?.trim();
  const name =
    description && description.toUpperCase() !== code ? description : brand;
  const localLogo = brand
    ? "/assets/tokens/" + code.toLowerCase() + ".svg"
    : undefined;
  return {
    assetId: code,
    logoUrl: localLogo ?? asset.logoUrl,
    name: name ?? "",
  };
}

function isStellarNativeAsset(asset: TransferAsset): boolean {
  return asset.assetId.toLowerCase() === "xlm";
}

export function TransferAssetBadge(properties: {
  asset: TransferAsset;
}): React.JSX.Element {
  if (isStellarNativeAsset(properties.asset)) {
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
        ticker={properties.asset.assetId.toUpperCase()}
        logoUrl={properties.asset.logoUrl}
        size={TOKEN_ICON_SIZE}
      />
    </span>
  );
}

export function TransferAssetChoice(properties: {
  asset: TransferAsset & { name: string };
}): React.JSX.Element {
  return (
    <span className="send-money-asset-select__main">
      <TransferAssetBadge
        key={properties.asset.assetId}
        asset={properties.asset}
      />
      <span className="send-money-asset-select__copy">
        <bdi className="send-money-asset-select__code">
          {properties.asset.assetId.toUpperCase()}
        </bdi>
        <span
          className="send-money-asset-select__label"
          title={properties.asset.name}
        >
          {properties.asset.name}
        </span>
      </span>
    </span>
  );
}
