import React from "react";
import { useTranslation } from "react-i18next";
import type { ListedInterestDeposit } from "../lib/list-after-placement";
import { usePlaceInterestDeposit } from "../model/use-place-interest-deposit";
import { useReturnInterestDeposit } from "../model/use-return-interest-deposit";
import { PlacementPoolField } from "./placement-pool-field";

export function PlaceInterestDeposit() {
  const { t: translate } = useTranslation("placement");
  const model = usePlaceInterestDeposit();
  const returning = useReturnInterestDeposit({
    assetId: model.assetId,
    selectedPool: model.selectedPool,
    deposits: model.deposits,
    privateAddress: model.privateAddress,
    replaceDeposits: model.replaceDeposits,
    releaseBalance: model.releaseBalance,
  });
  const ticker = model.assetId.toUpperCase();

  return (
    <section data-testid="place-interest-deposit">
      <PlacementFields model={model} translate={translate} ticker={ticker} />
      <InterestDepositList
        deposits={model.deposits}
        returnAccounts={model.returnAccounts}
        emptyLabel={translate("emptyDeposits")}
        line={(deposit) =>
          translate("underlying", { amount: deposit.underlying, asset: ticker })
        }
        address={returning.address}
        mainAddress={returning.mainAddress}
        addressLabel={translate("returnAddress")}
        returnLabel={translate("return")}
        returning={returning.returning}
        onAddress={returning.setRecipient}
        onReturn={(deposit) => {
          void returning.send(deposit);
        }}
      />
      {returning.failure ? (
        <p data-testid="return-error">{returning.failure}</p>
      ) : undefined}
    </section>
  );
}

function PlacementFields(input: {
  model: ReturnType<typeof usePlaceInterestDeposit>;
  translate: (key: string, values?: Record<string, string>) => string;
  ticker: string;
}) {
  const { model, translate, ticker } = input;
  return (
    <>
      <h1>{translate("title")}</h1>
      <p data-testid="placement-token" data-asset={ticker}>
        {translate("tokenLabel")}: {ticker}
      </p>
      <p data-testid="placement-percent" data-percent={model.percent}>
        {model.percent}%
      </p>
      <p data-testid="blend-venue">{translate("venueBlend")}</p>
      <PlacementPoolField
        pairs={model.pairs}
        selectedPool={model.selectedPool}
        poolLabel={translate("poolLabel")}
        chooseLabel={translate("choosePool")}
        onChoose={model.choosePool}
      />
      <label>
        {translate("amountLabel")}
        <input
          data-testid="placement-amount"
          value={model.amount}
          disabled={model.placing}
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
        data-live={model.liveBalance}
      >
        {translate("debit", {
          amount: model.amount,
          fee: model.fee,
        })}
      </p>
      <button
        type="button"
        data-testid="place-one-interest-deposit"
        disabled={
          model.placing ||
          !model.selectedPool ||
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
    </>
  );
}

function InterestDepositList(input: {
  deposits: ListedInterestDeposit[];
  returnAccounts: string[];
  emptyLabel: string;
  line: (deposit: ListedInterestDeposit) => string;
  address: string;
  mainAddress: string;
  addressLabel: string;
  returnLabel: string;
  returning: boolean;
  onAddress: (address: string) => void;
  onReturn: (deposit: ListedInterestDeposit) => void;
}) {
  if (input.deposits.length === 0) {
    return <p>{input.emptyLabel}</p>;
  }
  return (
    <>
      <label>
        {input.addressLabel}
        <input
          data-testid="return-private-address"
          data-main={input.mainAddress}
          value={input.address}
          onChange={(event) => {
            input.onAddress(event.target.value);
          }}
        />
      </label>
      {input.deposits.map((deposit) => (
        <div
          key={deposit.account}
          data-testid="interest-deposit"
          data-underlying={deposit.underlying}
          data-account={deposit.account}
          data-tx={deposit.txId}
          data-recipient={deposit.recipient ?? ""}
        >
          <p>{input.line(deposit)}</p>
          {deposit.underlying === "0" ||
          !input.returnAccounts.includes(deposit.account) ? undefined : (
            <button
              type="button"
              data-testid="return-interest-deposit"
              data-amount={deposit.underlying}
              disabled={input.returning}
              onClick={() => {
                input.onReturn(deposit);
              }}
            >
              {input.returnLabel}
            </button>
          )}
        </div>
      ))}
    </>
  );
}
