import React from "react";
import { TokenIcon } from "@/shared/ui/token-icon";
import type { SwapAssetOption } from "../model/use-swap-party";

export function SwapAssetChoice({
  label,
  assets,
  selected,
  onSelect,
}: {
  label: string;
  assets: SwapAssetOption[];
  selected: string | undefined;
  onSelect: (assetId: string) => void;
}): React.JSX.Element {
  return (
    <div className="swap-asset-choice" role="radiogroup" aria-label={label}>
      {assets.map((asset) => (
        <button
          key={asset.assetId}
          type="button"
          role="radio"
          aria-checked={asset.assetId === selected}
          onClick={() => onSelect(asset.assetId)}
        >
          <TokenIcon ticker={asset.assetId} logoUrl={asset.logoUrl} size={20} />
          {asset.assetId}
        </button>
      ))}
    </div>
  );
}
