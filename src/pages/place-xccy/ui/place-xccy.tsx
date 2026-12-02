import { Loader2 } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import {
  usePlaceXccyInterestDeposit,
  type XccyMarketOffer,
} from "@/features/place-interest-deposit";
import "@/shared/styles/placement.css";
import "@/shared/styles/transfer-flow.css";
import { MarketPicker } from "./market-picker";
import { PlacementAssetSelect } from "./placement-asset-select";

type XccyModel = ReturnType<typeof usePlaceXccyInterestDeposit>;

export function PlaceXccy() {
  const model = usePlaceXccyInterestDeposit();
  return (
    <React.Fragment>
      <div className="workspace__inner">
        <XccyForm model={model} />
      </div>
    </React.Fragment>
  );
}

function XccyForm(input: { model: XccyModel }) {
  const { t: translate } = useTranslation("placement");
  const { model } = input;
  const selected = model.selected;
  return (
    <section
      className="transfer-route"
      data-testid="place-xccy-interest-deposit"
      data-selected={selected ? "true" : "false"}
    >
      <div className="transfer-flow">
        <h2 className="transfer-flow__title">{translate("title")}</h2>
        <p
          className="placement-page__subtitle"
          data-testid="placement-token"
          data-asset={model.assetId.toUpperCase()}
        >
          {translate("protocols.xccy.name")}
        </p>
        <div className="transfer-send-panel">
          <PlacementCard model={model} selected={selected} />
          <PlaceButton
            model={model}
            selected={selected}
            label={translate("place")}
          />
          <Failure message={model.failure} />
        </div>
      </div>
    </section>
  );
}

function PlacementCard(input: {
  model: XccyModel;
  selected: XccyMarketOffer | undefined;
}) {
  const { t: translate } = useTranslation("placement");
  const { model, selected } = input;
  return (
    <div className="send-money-card">
      <PlacementAssetSelect
        assets={model.assets}
        assetId={model.assetId}
        onSelect={model.setAssetId}
      />
      <AmountField
        label={translate("amountLabel")}
        amount={model.amount}
        ticker={model.assetId.toUpperCase()}
        disabled={model.placing}
        onChange={model.setAmount}
      />
      <MarketPicker
        markets={model.markets}
        selected={selected}
        onChoose={model.chooseMarket}
      />
      <Summary
        testId="placement-fee"
        label={translate("feeLabel")}
        value={model.fee}
        fee={model.fee}
      />
      <p data-testid="placement-balance" data-before={model.balance}>
        {translate("debit", { amount: model.amount, fee: model.fee })}
      </p>
      <Dust visible={model.dust} message={translate("dust")} />
    </div>
  );
}

function PlaceButton(input: {
  model: XccyModel;
  selected: XccyMarketOffer | undefined;
  label: string;
}) {
  const blocked =
    input.model.placing ||
    !input.selected ||
    input.model.dust ||
    input.model.amount.trim().length === 0;
  return (
    <button
      type="button"
      className="send-money-continue"
      data-testid="place-one-xccy-interest-deposit"
      disabled={blocked}
      onClick={() => {
        void input.model.place();
      }}
    >
      {input.model.placing ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : undefined}
      {input.label}
    </button>
  );
}

function Failure(input: { message: string | undefined }) {
  if (!input.message) {
    return;
  }
  return (
    <p className="placement-error" data-testid="placement-error">
      {input.message}
    </p>
  );
}

function Dust(input: { visible: boolean; message: string }) {
  if (!input.visible) {
    return;
  }
  return (
    <p className="placement-error" data-testid="placement-dust">
      {input.message}
    </p>
  );
}

function AmountField(input: {
  label: string;
  amount: string;
  ticker: string;
  disabled: boolean;
  onChange: (amount: string) => void;
}) {
  return (
    <div className="send-money-amount-panel">
      <div className="send-money-amount-row">
        <div className="send-money-amount-row__meta">
          <span>{input.label}</span>
        </div>
        <div className="send-money-amount-row__input">
          <input
            aria-label={input.label}
            data-testid="placement-amount"
            inputMode="decimal"
            value={input.amount}
            disabled={input.disabled}
            placeholder="0"
            onChange={(event) => {
              input.onChange(event.target.value);
            }}
          />
          <span className="send-money-amount-code">{input.ticker}</span>
        </div>
      </div>
    </div>
  );
}

function Summary(input: {
  label: string;
  testId: string;
  value: string;
  fee?: string;
}) {
  return (
    <div className="send-money-summary-row">
      <span>{input.label}</span>
      <span
        className="send-money-summary-row__value"
        data-testid={input.testId}
        data-fee={input.fee}
      >
        {input.value}
      </span>
    </div>
  );
}
