import React from "react";
import { useTranslation } from "react-i18next";
import { usePlaceInterestDeposit } from "../model/use-place-interest-deposit";

export function PlaceInterestDeposit() {
  const { t: translate } = useTranslation("placement");
  const model = usePlaceInterestDeposit();
  const ticker = model.assetId.toUpperCase();

  return (
    <section data-testid="place-interest-deposit">
      <h1>{translate("title")}</h1>
      <p data-testid="placement-token" data-asset={ticker}>
        {translate("tokenLabel")}: {ticker}
      </p>
      <p data-testid="placement-percent" data-percent={model.percent}>
        {model.percent}%
      </p>
      <p data-testid="blend-venue">{translate("venueBlend")}</p>
      {model.selectedPool ? (
        <p
          data-testid="blend-pool"
          data-pool={model.selectedPool.blendPool}
          data-selected="true"
        >
          {translate("poolLabel")}: {model.selectedPool.blendPool}
        </p>
      ) : undefined}
      <label>
        {translate("amountLabel")}
        <input
          data-testid="placement-amount"
          value={model.amount}
          disabled={Boolean(model.deposit) || model.placing}
          onChange={(event) => {
            model.setAmount(event.target.value);
          }}
        />
      </label>
      <p data-testid="placement-fee" data-fee={model.fee}>
        {translate("feeLabel")}: {model.fee}
      </p>
      <p
        data-testid="placement-balance"
        data-before={model.balance}
        data-after={model.remaining ?? ""}
      >
        {translate("debit", {
          amount: model.deposit?.underlying ?? model.amount,
          fee: model.fee,
        })}
      </p>
      <button
        type="button"
        data-testid="place-one-interest-deposit"
        disabled={
          Boolean(model.deposit) ||
          model.placing ||
          model.amount.trim().length === 0
        }
        onClick={() => {
          void model.place();
        }}
      >
        {translate("place")}
      </button>
      {model.failure ? (
        <p data-testid="placement-error">{model.failure}</p>
      ) : undefined}
      {model.deposit ? (
        <p data-testid="interest-deposit" data-underlying={model.deposit.underlying}>
          {translate("underlying", { amount: model.deposit.underlying, asset: ticker })}
        </p>
      ) : (
        <p>{translate("emptyDeposits")}</p>
      )}
    </section>
  );
}
