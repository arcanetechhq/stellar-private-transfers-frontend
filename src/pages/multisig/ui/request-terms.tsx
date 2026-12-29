import React from "react";
import { useTranslation } from "react-i18next";
import { requestCost } from "@/features/shared-accounts";
import { useAccountAssets } from "../model/use-account-assets";
import { usePeople } from "../model/use-people";
import { AssetIcon, CopyValue, Money } from "./primitives";
import type { RequestProperties } from "./request-properties";

function MoneyTerms({
  request,
}: Pick<RequestProperties, "request">): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  const { describe } = useAccountAssets();
  const { summary, kind } = request;
  if (!summary.asset) {
    return undefined;
  }
  const asset = describe(summary.asset);
  if (kind === "merge") {
    return (
      <div>
        <dt>{translate("asset")}</dt>
        <dd className="tre-row">
          <AssetIcon asset={asset} />
          {asset.ticker}
        </dd>
      </div>
    );
  }
  return (
    <>
      <div>
        <dt>{translate("amount")}</dt>
        <dd className="tre-row">
          <AssetIcon asset={asset} />
          <Money amount={summary.amount} asset={asset} />
        </dd>
      </div>
      <div>
        <dt>{translate("fee")}</dt>
        <dd>
          <Money amount={summary.fee} asset={asset} />
        </dd>
      </div>
      <div>
        <dt>{translate("totalDebit")}</dt>
        <dd>
          <strong>
            <Money amount={requestCost(request)} asset={asset} />
          </strong>
        </dd>
      </div>
    </>
  );
}

export function RequestTerms({
  account,
  request,
}: RequestProperties): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const people = usePeople(account);
  const { recipient, summary } = request;
  const name = recipient ? people.nameOf(recipient) : undefined;
  return (
    <dl className="tre-details gd-terms">
      {recipient ? (
        <div className="tre-wide">
          <dt>
            {translate("recipient")}
            {name ? ` · ${name}` : ""}
          </dt>
          <dd>
            <CopyValue value={recipient} />
          </dd>
        </div>
      ) : undefined}
      {summary.asset ? (
        <div className="tre-wide">
          <dt>{translate("contract")}</dt>
          <dd>
            <CopyValue value={summary.asset} />
          </dd>
        </div>
      ) : undefined}
      <MoneyTerms request={request} />
    </dl>
  );
}
