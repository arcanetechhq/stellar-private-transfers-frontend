import React from "react";
import { useTranslation } from "react-i18next";
import { shortenStellarAddress } from "@/shared/lib/shorten-stellar-address";
import { PaymentTicket } from "@/shared/ui/payment-composer";
import { closedTime } from "../lib/closed-time";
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

function ClosedOn({
  request,
}: Pick<RequestProperties, "request">): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  const time = closedTime(request);
  return time === undefined ? undefined : (
    <div>
      <dt>{translate("closedOn")}</dt>
      <dd>{formatMoment(time)}</dd>
    </div>
  );
}

export function RequestDates({
  account,
  request,
  className = "",
}: RequestProperties & { className?: string }): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { nameOf } = usePeople(account);
  const { author, receipt, createdAt } = request;
  const name = author ? nameOf(author) : undefined;
  const isClosedChange =
    request.kind === "team-change" && closedTime(request) !== undefined;
  return (
    <dl className={`tre-details ${className}`}>
      {author ? (
        <div className="tre-wide">
          <dt>
            {translate("by")}
            {name ? ` · ${name}` : ""}
          </dt>
          <dd>
            <CopyValue value={author} />
          </dd>
        </div>
      ) : undefined}
      {createdAt === undefined ? undefined : (
        <div>
          <dt>{translate("proposed")}</dt>
          <dd>{formatMoment(createdAt)}</dd>
        </div>
      )}
      {isClosedChange ? undefined : (
        <div>
          <dt>{translate("expiry")}</dt>
          <dd>{formatMoment(request.expiresAt)}</dd>
        </div>
      )}
      <ClosedOn request={request} />
      <div className="tre-wide">
        <dt>{translate("reference")}</dt>
        <dd>
          <CopyValue value={request.id} />
        </dd>
      </div>
      {receipt ? (
        <div className="tre-wide gd-transaction">
          <dt>{translate("transaction")}</dt>
          <dd>
            <CopyValue value={receipt.txHash} />
          </dd>
        </div>
      ) : undefined}
    </dl>
  );
}

export function RequestSide({
  account,
  request,
}: RequestProperties): React.JSX.Element {
  return (
    <div className="pl-customer">
      <Ticket account={account} request={request} />
      <RequestDates
        account={account}
        request={request}
        className="tre-panel ui-card gd-meta"
      />
    </div>
  );
}
