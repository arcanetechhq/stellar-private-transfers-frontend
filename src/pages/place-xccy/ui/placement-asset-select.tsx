import { Check, ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { AssetDto } from "@/entities/asset";
import { xccyMarkets } from "@/shared/config/xccy-placement";
import { useDismissOnOutsideClick } from "@/shared/hooks";
import { AssetRowIcon } from "@/shared/ui/asset-row-icon";

type PlacementAssetSelectProperties = {
  assets: AssetDto[];
  assetId: string;
  onSelect: (assetId: string) => void;
};

export function PlacementAssetSelect({
  assets,
  assetId,
  onSelect,
}: PlacementAssetSelectProperties) {
  const { t: translate } = useTranslation("placement");
  const menu = useDismissOnOutsideClick<HTMLDivElement>();
  const options = placeableAssets(assets);
  const selected =
    options.find((asset) => asset.assetId === assetId) ??
    assets.find((asset) => asset.assetId === assetId);

  return (
    <div ref={menu.ref} className="send-money-asset-select">
      <button
        type="button"
        className="send-money-asset-select__button"
        data-testid="placement-asset-select"
        data-open={menu.isOpen ? "true" : undefined}
        aria-haspopup="menu"
        aria-expanded={menu.isOpen}
        aria-label={translate("selectAsset")}
        onClick={menu.toggle}
      >
        <AssetChoice asset={selected} placeholder={translate("selectAsset")} />
        <span className="send-money-asset-select__right">
          <ChevronDown size={18} strokeWidth={1.6} />
        </span>
      </button>
      {menu.isOpen ? (
        <AssetMenu
          options={options}
          assetId={assetId}
          label={translate("selectAsset")}
          onSelect={(next) => {
            onSelect(next);
            menu.close();
          }}
        />
      ) : undefined}
    </div>
  );
}

function AssetChoice(input: {
  asset: AssetDto | undefined;
  placeholder: string;
}) {
  if (!input.asset) {
    return (
      <span className="send-money-asset-select__code">{input.placeholder}</span>
    );
  }
  const ticker = input.asset.assetId.toUpperCase();
  return (
    <span className="send-money-asset-select__main">
      <AssetRowIcon ticker={ticker} logoUrl={input.asset.logoUrl} />
      <span className="send-money-asset-select__copy">
        <span className="send-money-asset-select__code">{ticker}</span>
        <span className="send-money-asset-select__label">
          {input.asset.name}
        </span>
      </span>
    </span>
  );
}

function AssetMenu(input: {
  options: AssetDto[];
  assetId: string;
  label: string;
  onSelect: (assetId: string) => void;
}) {
  return (
    <span
      className="send-money-asset-menu"
      role="menu"
      aria-label={input.label}
    >
      {input.options.map((option) => (
        <button
          type="button"
          key={option.assetId}
          className="send-money-asset-option"
          data-testid="placement-asset-option"
          data-asset={option.assetId.toUpperCase()}
          role="menuitemradio"
          aria-checked={option.assetId === input.assetId}
          onClick={() => {
            input.onSelect(option.assetId);
          }}
        >
          <AssetRowIcon
            ticker={option.assetId.toUpperCase()}
            logoUrl={option.logoUrl}
          />
          <span>{option.assetId.toUpperCase()}</span>
          {option.assetId === input.assetId ? (
            <Check size={16} strokeWidth={1.7} />
          ) : undefined}
        </button>
      ))}
    </span>
  );
}

function placeableAssets(assets: AssetDto[]): AssetDto[] {
  const ids = new Set(xccyMarkets().map((market) => market.assetId));
  return assets.filter((asset) => ids.has(asset.assetId));
}
