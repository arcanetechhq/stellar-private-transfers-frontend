import React from "react";
import { useTranslation } from "react-i18next";
import { shortenStellarAddress } from "@/shared/lib/shorten-stellar-address";
import { PaymentTicket } from "@/shared/ui/payment-composer";
import { formatAmount, formatMoment } from "../lib/format";
import { useAccountAssets } from "../model/use-account-assets";
import { usePeople } from "../model/use-people";
import { CopyValue } from "./primitives";
import type { RequestProperties } from "./request-properties";

function Ticket({
  account,
  request,
}: RequestProperties): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  const { describe } = useAccountAssets();
  const { recipient } = request;
  const { asset, amount } = request.summary;
  if (!asset || !recipient) {
    return undefined;
  }
  return (
    <PaymentTicket
      label={translate("transfer")}
      identity={
        <bdi className="tre-source" title={account.name}>
          {account.name}
        </bdi>
      }
      amountLabel={translate("transferAmount")}
      assetId={describe(asset).ticker}
      formattedAmount={formatAmount(amount)}
    >
      <span className="tre-payee">{translate("recipient")}</span>
      <bdi title={recipient}>{shortenStellarAddress(recipient)}</bdi>
    </PaymentTicket>
  );
}

export function RequestSide({
  account,
  request,
}: RequestProperties): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const people = usePeople(account);
  const { author, receipt, closedAt } = request;
  return (
    <div className="pl-customer">
      <Ticket account={account} request={request} />
      <dl className="tre-details tre-panel ui-card gd-meta">
        <div className="tre-wide">
          <dt>{translate("account")}</dt>
          <dd>
            <bdi>{account.name}</bdi>
          </dd>
        </div>
        {author ? (
          <div className="tre-wide">
            <dt>
              {translate("by")} · {people.labelOf(author)}
            </dt>
            <dd>
              <CopyValue value={author} />
            </dd>
          </div>
        ) : undefined}
        <div>
          <dt>{translate("expiry")}</dt>
          <dd>{formatMoment(request.expiresAt)}</dd>
        </div>
        {closedAt !== undefined && !receipt ? (
          <div>
            <dt>{translate("closedAt")}</dt>
            <dd>{formatMoment(closedAt)}</dd>
          </div>
        ) : undefined}
        {receipt ? (
          <>
            <div>
              <dt>{translate("executedAt")}</dt>
              <dd>{formatMoment(receipt.time)}</dd>
            </div>
            <div className="tre-wide gd-transaction">
              <dt>{translate("transaction")}</dt>
              <dd>
                <CopyValue value={receipt.txHash} />
              </dd>
            </div>
          </>
        ) : undefined}
      </dl>
    </div>
  );
}
