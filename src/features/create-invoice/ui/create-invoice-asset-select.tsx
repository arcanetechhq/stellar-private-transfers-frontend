import React from "react";
import { Check, ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useDismissOnOutsideClick } from "@/shared/hooks";
import { TokenIcon } from "@/shared/ui/token-icon";
import type { AssetWithTrustline } from "@/entities/asset";

type CreateInvoiceAssetSelectProperties = {
  assets: AssetWithTrustline[];
  selectedAsset: AssetWithTrustline | undefined;
  onSelect: (asset: AssetWithTrustline) => void;
};

function AssetSelectLabel(properties: {
  asset: AssetWithTrustline | undefined;
  placeholder: string;
}): React.JSX.Element {
  if (!properties.asset) {
    return (
      <span className="send-money-asset-select__copy">
        <span className="send-money-asset-select__code">
          {properties.placeholder}
        </span>
      </span>
    );
  }
  return (
    <>
      <span className="send-money-asset-select__main">
        <TokenIcon
          ticker={properties.asset.assetId.toUpperCase()}
          logoUrl={properties.asset.logoUrl}
          size={40}
        />
        <span className="send-money-asset-select__copy">
          <span className="send-money-asset-select__code">
            {properties.asset.assetId.toUpperCase()}
          </span>
          <span className="send-money-asset-select__label">
            {properties.asset.name}
          </span>
        </span>
      </span>
      <span className="send-money-asset-select__right">
        <ChevronDown size={18} strokeWidth={1.6} />
      </span>
    </>
  );
}

export function CreateInvoiceAssetSelect(
  properties: CreateInvoiceAssetSelectProperties,
): React.JSX.Element {
  const { t: translate } = useTranslation("invoice");
  const menu = useDismissOnOutsideClick<HTMLDivElement>();

  function handleSelect(asset: AssetWithTrustline) {
    properties.onSelect(asset);
    menu.close();
  }

  return (
    <div ref={menu.ref} className="send-money-asset-select">
      <button
        type="button"
        className="send-money-asset-select__button"
        data-testid="create-invoice-asset-select"
        data-open={menu.isOpen ? "true" : undefined}
        aria-haspopup="menu"
        aria-expanded={menu.isOpen}
        aria-label={translate("selectAsset")}
        disabled={properties.assets.length === 0}
        onClick={menu.toggle}
      >
        <AssetSelectLabel
          asset={properties.selectedAsset}
          placeholder={translate("selectAsset")}
        />
      </button>
      {menu.isOpen ? (
        <span
          className="send-money-asset-menu"
          role="menu"
          aria-label={translate("selectAsset")}
        >
          {properties.assets.map((option) => (
            <button
              type="button"
              key={option.assetId}
              className="send-money-asset-option"
              data-testid="create-invoice-asset-option"
              data-asset={option.assetId.toUpperCase()}
              data-active={
                option.assetId === properties.selectedAsset?.assetId
                  ? "true"
                  : undefined
              }
              role="menuitemradio"
              aria-checked={option.assetId === properties.selectedAsset?.assetId}
              onClick={() => handleSelect(option)}
            >
              <TokenIcon
                ticker={option.assetId.toUpperCase()}
                logoUrl={option.logoUrl}
                size={40}
              />
              <span className="send-money-asset-option__text">
                <span>{option.assetId.toUpperCase()}</span>
                <span>{option.name}</span>
              </span>
              {option.assetId === properties.selectedAsset?.assetId ? (
                <Check size={16} strokeWidth={1.7} />
              ) : undefined}
            </button>
          ))}
        </span>
      ) : undefined}
    </div>
  );
}
