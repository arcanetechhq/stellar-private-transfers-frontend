import React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/shared/ui/select";
import { currency, TransferAssetChoice } from "@/shared/ui/transfer-asset";
import "@/shared/styles/transfer-flow.css";
import "./composer.css";

type AssetOption = {
  assetId: string;
  name?: string;
  logoUrl?: string | null;
  disabled?: boolean;
};

type ValueFieldsProperties = {
  amountId: string;
  amountLabel: string;
  placeholder: string;
  amount: string;
  onAmount: (amount: string) => void;
  onBlur?: () => void;
  error?: string;
  assetFieldId: string;
  assetLabel: string;
  options: AssetOption[];
  asset: string;
  onAsset: (value: string) => void;
  disabled: boolean;
  keepsCommas?: boolean;
  amountTestId?: string;
  assetTestId?: string;
};

function AmountField(properties: ValueFieldsProperties): React.JSX.Element {
  const errorId = properties.amountId + "-error";
  const change = (text: string) => {
    properties.onAmount(properties.keepsCommas ? text : text.replace(",", "."));
  };
  return (
    <div className="pl-field">
      <label htmlFor={properties.amountId}>{properties.amountLabel}</label>
      <div className="pl-amount-box" data-error={Boolean(properties.error)}>
        <input
          id={properties.amountId}
          data-testid={properties.amountTestId}
          inputMode="decimal"
          autoComplete="off"
          placeholder={properties.placeholder}
          value={properties.amount}
          onChange={(event) => {
            change(event.target.value.trim());
          }}
          style={
            { "--characters": properties.amount.length } as React.CSSProperties
          }
          onBlur={properties.onBlur}
          disabled={properties.disabled}
          aria-invalid={Boolean(properties.error)}
          aria-describedby={properties.error ? errorId : undefined}
        />
      </div>
    </div>
  );
}

function AssetField(properties: ValueFieldsProperties): React.JSX.Element {
  const selected = properties.options.find(
    (item) => item.assetId === properties.asset,
  );
  return (
    <div className="pl-field send-money-asset-select">
      <label htmlFor={properties.assetFieldId}>{properties.assetLabel}</label>
      <Select
        value={properties.asset}
        onValueChange={properties.onAsset}
        disabled={properties.disabled}
      >
        <SelectTrigger
          id={properties.assetFieldId}
          data-testid={properties.assetTestId}
          aria-label={properties.assetLabel}
          className="send-money-asset-select__button pl-asset"
        >
          {selected ? (
            <TransferAssetChoice asset={currency(selected)} />
          ) : (
            properties.assetLabel
          )}
        </SelectTrigger>
        <SelectContent
          align="end"
          className="pl-menu pl-currency-menu"
          position="popper"
          sideOffset={6}
          collisionPadding={12}
        >
          {properties.options.map((option) => (
            <SelectItem
              key={option.assetId}
              value={option.assetId}
              textValue={option.assetId}
              disabled={option.disabled}
              data-testid="create-invoice-asset-option"
              data-asset={option.assetId.toUpperCase()}
            >
              <TransferAssetChoice asset={currency(option)} />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function ValueFields(
  properties: ValueFieldsProperties,
): React.JSX.Element {
  const errorId = properties.amountId + "-error";
  return (
    <div className="pl-value-row">
      <AmountField {...properties} />
      <AssetField {...properties} />
      {properties.error ? (
        <p id={errorId} role="alert">
          {properties.error}
        </p>
      ) : undefined}
    </div>
  );
}
