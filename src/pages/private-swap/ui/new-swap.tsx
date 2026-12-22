import React from "react";
import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import "@/shared/styles/transfer-flow.css";
import { createSwap } from "@/features/private-swap";
import { ZERO_STROOPS } from "@/shared/lib/privacy-sdk/constants";
import { amountInputToStroops } from "@/shared/lib/stellar/stroops";
import { useSwapErrorText } from "../model/use-swap-error";
import { useSwapParty, type SwapAssetOption } from "../model/use-swap-party";
import { SwapAssetChoice } from "./swap-asset-choice";
import "./private-swap.css";

type SideProperties = {
  side: "give" | "receive";
  title: string;
  assets: SwapAssetOption[];
  asset: SwapAssetOption | undefined;
  amount: string;
  onAmount: (value: string) => void;
  onAsset: (assetId: string) => void;
};

function SwapSide(properties: SideProperties): React.JSX.Element {
  const { side, title, assets, asset, amount, onAmount, onAsset } = properties;
  const { t: translate } = useTranslation("swap");
  return (
    <div className="send-money-amount-row">
      <div className="send-money-amount-row__meta">
        <span>{title}</span>
        {side === "give" && asset ? (
          <span>
            {translate("available", {
              amount: `${asset.balance} ${asset.assetId}`,
            })}
          </span>
        ) : undefined}
      </div>
      <div className="send-money-amount-row__input">
        <input
          aria-label={translate(`${side}Amount`)}
          data-testid={`swap-${side}-amount`}
          inputMode="decimal"
          placeholder="0"
          value={amount}
          onChange={(event) => onAmount(event.target.value)}
        />
        <SwapAssetChoice
          label={translate(`${side}Asset`)}
          assets={assets}
          selected={asset?.assetId}
          onSelect={onAsset}
        />
      </div>
    </div>
  );
}

function useNewSwap() {
  const navigate = useNavigate();
  const errorText = useSwapErrorText();
  const { party, assets } = useSwapParty();
  const [give, setGive] = React.useState({ assetId: "", amount: "" });
  const [receive, setReceive] = React.useState({ assetId: "", amount: "" });
  const [error, setError] = React.useState<string | undefined>();
  const [creating, setCreating] = React.useState(false);
  const sell =
    assets.find((asset) => asset.assetId === give.assetId) ?? assets[0];
  const buy =
    assets.find(
      (asset) =>
        asset.assetId === receive.assetId && asset.assetId !== sell?.assetId,
    ) ?? assets.find((asset) => asset.assetId !== sell?.assetId);
  const sellAmount = amountInputToStroops(give.amount) ?? ZERO_STROOPS;
  const buyAmount = amountInputToStroops(receive.amount) ?? ZERO_STROOPS;
  const ready =
    Boolean(sell && buy && party.privateAddress) &&
    sellAmount > ZERO_STROOPS &&
    buyAmount > ZERO_STROOPS;

  const submit = async () => {
    if (!sell || !buy) {
      return;
    }
    setCreating(true);
    setError(undefined);
    try {
      const record = await createSwap(party, {
        sell,
        sellAmount,
        buy,
        buyAmount,
      });
      void navigate(`/swap/${record.id}#${record.keyHex}`);
    } catch (error_) {
      setError(errorText(error_));
      setCreating(false);
    }
  };
  return {
    assets,
    sell,
    buy,
    give,
    setGive,
    receive,
    setReceive,
    ready,
    creating,
    error,
    submit,
  };
}

export function NewSwap(): React.JSX.Element {
  const { t: translate } = useTranslation("swap");
  const swap = useNewSwap();
  return (
    <div className="workspace__inner">
      <div className="transfer-route">
        <form
          className="transfer-flow"
          data-testid="new-swap"
          onSubmit={(event) => {
            event.preventDefault();
            void swap.submit();
          }}
        >
          <h2 className="transfer-flow__title">{translate("formTitle")}</h2>
          <div className="send-money-card">
            <div className="send-money-amount-panel">
              <SwapSide
                side="give"
                title={translate("youGive")}
                assets={swap.assets}
                asset={swap.sell}
                amount={swap.give.amount}
                onAmount={(amount) => swap.setGive({ ...swap.give, amount })}
                onAsset={(assetId) => swap.setGive({ ...swap.give, assetId })}
              />
              <SwapSide
                side="receive"
                title={translate("youReceive")}
                assets={swap.assets.filter(
                  (asset) => asset.assetId !== swap.sell?.assetId,
                )}
                asset={swap.buy}
                amount={swap.receive.amount}
                onAmount={(amount) =>
                  swap.setReceive({ ...swap.receive, amount })
                }
                onAsset={(assetId) =>
                  swap.setReceive({ ...swap.receive, assetId })
                }
              />
            </div>
            {swap.error ? (
              <div className="send-money-error" role="alert">
                {swap.error}
              </div>
            ) : undefined}
          </div>
          <button
            type="submit"
            className="send-money-continue"
            data-testid="swap-create"
            disabled={!swap.ready || swap.creating}
          >
            {swap.creating ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : undefined}
            {translate(swap.creating ? "creating" : "create")}
          </button>
        </form>
      </div>
    </div>
  );
}
