import React from "react";
import { ArrowDownLeft, ArrowUpRight, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { getAssetUsdPrice } from "@/entities/asset";
import {
  refreshSharedAccounts,
  sharedAccountPaths,
} from "@/features/shared-accounts";
import {
  BalanceAmount,
  BalanceVisibilityButton,
} from "@/shared/ui/balance-card";
import { Orbit } from "@/shared/ui/orbit";
import { Skeleton } from "@/shared/ui/skeleton";
import { HIDDEN_AMOUNT } from "../lib/format";
import { dollarPortfolio } from "../lib/portfolio";
import { useAssetRows } from "../model/use-asset-rows";
import { useIsChecking } from "../model/use-is-checking";
import { BalanceCheck } from "./balance-check";
import { ExitLink } from "./closed-account";
import { ActionButton } from "./primitives";

const REFRESH_ICON_SIZE = 15;

function amountWidth(value: string): React.CSSProperties {
  return { "--balance-width": value.length + 1 } as React.CSSProperties;
}

function QuickActions({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  return (
    <div className="tre-quick">
      <Link
        className="balance-card__action-button"
        data-variant="primary"
        to={sharedAccountPaths.propose(account.id)}
      >
        <ArrowUpRight />
        {translate("propose")}
      </Link>
      <Link
        className="balance-card__action-button"
        data-variant="outline"
        to={sharedAccountPaths.receive(account.id)}
      >
        <ArrowDownLeft />
        {translate("receive")}
      </Link>
    </div>
  );
}

function Actions({
  account,
  isChecking,
}: {
  account: SharedAccountView;
  isChecking: boolean;
}): React.JSX.Element | undefined {
  if (account.isClosed) {
    return (
      <div className="tre-quick">
        <ExitLink account={account} />
      </div>
    );
  }
  return isChecking ? undefined : <QuickActions account={account} />;
}

function Total({
  value,
  hidden,
}: {
  value: string;
  hidden: boolean;
}): React.JSX.Element {
  return (
    <h2
      className="balance-card__amount"
      style={amountWidth(hidden ? "" : value)}
    >
      {hidden ? (
        HIDDEN_AMOUNT
      ) : (
        <>
          $<BalanceAmount value={value} />
        </>
      )}
    </h2>
  );
}

function BalanceLabel(properties: {
  hidden: boolean;
  toggle: () => void;
  isChecking: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { hidden, toggle, isChecking } = properties;
  return (
    <div className="tre-row tre-balance-label">
      <span>{translate("portfolio")}</span>
      {isChecking ? undefined : (
        <span className="tre-fiat">{translate("est")}</span>
      )}
      <BalanceVisibilityButton
        hidden={hidden}
        toggle={toggle}
        label={translate(hidden ? "showAmounts" : "hideAmounts")}
      />
      <ActionButton
        className="tre-icon"
        aria-label={translate("refresh")}
        title={translate("refresh")}
        run={refreshSharedAccounts}
        icon={<RefreshCw size={REFRESH_ICON_SIZE} />}
      />
    </div>
  );
}

export function BalancePanel(properties: {
  account: SharedAccountView;
  hidden: boolean;
  toggle: () => void;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { account, hidden, toggle } = properties;
  const rows = useAssetRows(account);
  const isChecking = useIsChecking();
  const { values } = dollarPortfolio(rows, (asset) => {
    const row = rows.find((item) => item.asset === asset);
    return getAssetUsdPrice(row?.label.dto?.assetId ?? asset);
  });
  const show = (value: string) => (hidden ? HIDDEN_AMOUNT : `$${value}`);
  return (
    <section
      className="tre-balance ui-card"
      data-checking={isChecking || undefined}
      data-verified={!isChecking || undefined}
    >
      <Orbit />
      <div className="balance-card__summary">
        <BalanceLabel hidden={hidden} toggle={toggle} isChecking={isChecking} />
        <div className="balance-card__amount-row">
          {isChecking ? (
            <Skeleton className="groups-loading-total" aria-hidden="true" />
          ) : (
            <Total value={values.total} hidden={hidden} />
          )}
        </div>
      </div>
      <Actions account={account} isChecking={isChecking} />
      {isChecking ? (
        <BalanceCheck />
      ) : (
        <dl className="tre-breakdown">
          {(["available", "inRequests"] as const).map((key) => (
            <div key={key}>
              <dt>{translate(key)}</dt>
              <dd style={amountWidth(values[key])}>{show(values[key])}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
