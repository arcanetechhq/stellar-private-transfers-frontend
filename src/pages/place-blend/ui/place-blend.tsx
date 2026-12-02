import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { usePlaceInterestDeposit } from "@/features/place-interest-deposit";
import "@/shared/styles/placement.css";
import "@/shared/styles/transfer-flow.css";
import { PlacementAssetSelect } from "./placement-asset-select";

export function PlaceBlend() {
  const { t: translate } = useTranslation("placement");
  const model = usePlaceInterestDeposit();
  const ticker = model.assetId.toUpperCase();

  return (
    <div className="workspace__inner">
      <section
        className="transfer-route"
        data-testid="place-interest-deposit"
        data-pool={model.selectedPool?.blendPool ?? ""}
        data-selected={model.selectedPool ? "true" : "false"}
      >
        <div className="transfer-flow">
          <h2 className="transfer-flow__title">{translate("title")}</h2>
          <p
            className="placement-page__subtitle"
            data-testid="placement-token"
            data-asset={ticker}
          >
            {translate("protocols.blend.name")}
          </p>
          <div className="transfer-send-panel">
            <div className="send-money-card">
              <PlacementAssetSelect
                assets={model.assets}
                assetId={model.assetId}
                onSelect={model.setAssetId}
              />
              <AmountField
                label={translate("amountLabel")}
                amount={model.amount}
                ticker={ticker}
                disabled={model.placing}
                onChange={model.setAmount}
              />
              <div className="send-money-summary-row">
                <span>{translate("feeLabel")}</span>
                <span
                  className="send-money-summary-row__value"
                  data-testid="placement-fee"
                  data-fee={model.fee}
                >
                  {model.fee}
                </span>
              </div>
              <p
                data-testid="placement-balance"
                data-before={model.balance}
                data-after={model.remaining ?? ""}
                data-live={model.liveBalance}
              >
                {translate("debit", { amount: model.amount, fee: model.fee })}
              </p>
            </div>
            <PlaceSubmit
              placing={model.placing}
              label={translate("place")}
              disabled={
                model.placing ||
                !model.selectedPool ||
                model.amount.trim().length === 0
              }
              onPlace={() => {
                void model.place();
              }}
            />
            {model.failure ? (
              <p className="placement-error" data-testid="placement-error">
                {model.failure}
              </p>
            ) : undefined}
          </div>
        </div>
      </section>
    </div>
  );
}

function PlaceSubmit(input: {
  placing: boolean;
  label: string;
  disabled: boolean;
  onPlace: () => void;
}) {
  return (
    <button
      type="button"
      className="send-money-continue"
      data-testid="place-one-interest-deposit"
      disabled={input.disabled}
      onClick={input.onPlace}
    >
      {input.placing ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : null}
      {input.label}
    </button>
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
