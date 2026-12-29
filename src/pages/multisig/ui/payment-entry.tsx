import React, { useState } from "react";
import { ChevronDown, ChevronRight, ChevronUp, Combine } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { SharedAccountRequest } from "@arcanetech/privacy-sdk-stellar";
import { requestCost, sharedAccountPaths } from "@/features/shared-accounts";
import { shortenStellarAddress } from "@/shared/lib/shorten-stellar-address";
import { formatMoment } from "../lib/format";
import { useAccountAssets } from "../model/use-account-assets";
import { usePeople } from "../model/use-people";
import { AssetIcon, Money } from "./primitives";
import type { RequestProperties } from "./request-properties";
import { Progress, RequestStatus } from "./request-status";

const ICON_SIZE = 17;
const CHEVRON_SIZE = 15;

type PaymentEntryProperties = RequestProperties & {
  hidden: boolean;
  showAccount?: boolean;
  time: string;
};

function Summary(properties: {
  request: SharedAccountRequest;
  hidden: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { describe } = useAccountAssets();
  const { request, hidden } = properties;
  const { summary, kind } = request;
  if (!summary.asset || kind === "merge") {
    return (
      <span className="tre-row tre-amount">
        <Combine size={ICON_SIZE} aria-hidden="true" />
        {translate(`kind.${kind}`)}
      </span>
    );
  }
  const asset = describe(summary.asset);
  return (
    <span className="tre-row tre-amount">
      <AssetIcon asset={asset} />
      <Money amount={summary.amount} asset={asset} hidden={hidden} />
    </span>
  );
}

function EntryLines(
  properties: PaymentEntryProperties & { indicator: React.ReactNode },
): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { account, request, hidden, showAccount, time } = properties;
  const { labelOf } = usePeople(account);
  const { recipient, approvedBy, approvalsNeeded } = request;
  return (
    <>
      {showAccount ? (
        <span className="tre-destinations">
          {translate("fromAccount")} <bdi>{account.name}</bdi>
          {recipient ? (
            <>
              {" "}
              · {translate("to")} <bdi>{labelOf(recipient)}</bdi>
            </>
          ) : undefined}
        </span>
      ) : undefined}
      <span className="tre-bar">
        <Summary request={request} hidden={hidden} />
        <RequestStatus
          account={account}
          request={request}
          isPersonal={showAccount}
        />
      </span>
      <span className="tre-bar tre-destinations">
        <span>
          {translate(`kind.${request.kind}`)}{" "}
          <bdi>#{shortenStellarAddress(request.id)}</bdi>
        </span>
        <span>{time}</span>
      </span>
      <span className="tre-bar tre-next">
        {approvalsNeeded > 0 ? (
          <Progress approved={approvedBy.length} required={approvalsNeeded} />
        ) : (
          <span />
        )}
        <span className="tre-review">
          {translate("transfer")}
          {properties.indicator}
        </span>
      </span>
    </>
  );
}

function Detail(properties: {
  label: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <span className="tre-bar tre-destinations">
      <span>{properties.label}</span>
      <bdi>{properties.children}</bdi>
    </span>
  );
}

function ClosedDetails({
  request,
  hidden,
}: PaymentEntryProperties): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { describe } = useAccountAssets();
  const { summary, kind } = request;
  const asset =
    summary.asset && kind !== "merge" ? describe(summary.asset) : undefined;
  return (
    <>
      {asset ? (
        <>
          <Detail label={translate("fee")}>
            <Money amount={summary.fee} asset={asset} hidden={hidden} />
          </Detail>
          <Detail label={translate("totalDebit")}>
            <Money
              amount={requestCost(request)}
              asset={asset}
              hidden={hidden}
            />
          </Detail>
        </>
      ) : undefined}
      <Detail label={translate("expiry")}>
        {formatMoment(request.expiresAt)}
      </Detail>
      <Detail label={translate("reference")}>{request.id}</Detail>
    </>
  );
}

function ClosedEntry(properties: PaymentEntryProperties): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const [expanded, setExpanded] = useState(false);
  const { account, request } = properties;
  const Toggle = expanded ? ChevronUp : ChevronDown;
  return (
    <li>
      <button
        type="button"
        className="tre-entry"
        aria-expanded={expanded}
        onClick={() => {
          setExpanded(!expanded);
        }}
      >
        <EntryLines
          {...properties}
          indicator={<Toggle size={CHEVRON_SIZE} />}
        />
        {expanded ? <ClosedDetails {...properties} /> : undefined}
      </button>
      {expanded ? (
        <Link
          className="tre-text groups-entry-link"
          to={sharedAccountPaths.request(account.id, request.id)}
        >
          {translate("openClosed")}
          <ChevronRight size={CHEVRON_SIZE} aria-hidden="true" />
        </Link>
      ) : undefined}
    </li>
  );
}

export function PaymentEntry(
  properties: PaymentEntryProperties,
): React.JSX.Element {
  const { account, request, showAccount } = properties;
  const isFolded = request.status !== "open" && !showAccount;
  if (isFolded) {
    return <ClosedEntry {...properties} />;
  }
  return (
    <li>
      <Link
        className="tre-entry"
        to={sharedAccountPaths.request(account.id, request.id)}
      >
        <EntryLines
          {...properties}
          indicator={<ChevronRight size={CHEVRON_SIZE} />}
        />
      </Link>
    </li>
  );
}
