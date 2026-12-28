import React from "react";
import {
  ArrowDownLeft,
  ArrowUpFromLine,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { getAssetUsdPrice } from "@/entities/asset";
import {
  assetMoney,
  refreshSharedAccounts,
  sharedAccountPaths,
  useSharedAccounts,
} from "@/features/shared-accounts";
import {
  BalanceAmount,
  BalanceVisibilityButton,
} from "@/shared/ui/balance-card";
import { Orbit } from "@/shared/ui/orbit";
import { formatAmount, formatMoment } from "../lib/format";
import { dollarPortfolio, type PortfolioRow } from "../lib/portfolio";
import { useAccountAssets, type AssetLabel } from "../model/use-account-assets";
import { ExitLink } from "./closed-account";
import { ActionButton, AssetIcon } from "./primitives";
import { NO_STROOPS } from "@/shared/lib/stellar/stroops";

const ICON_SIZE = 17;
const HIDDEN_AMOUNT = "••••••";
const COLUMNS = ["total", "inRequests", "available"] as const;

type AssetRow = PortfolioRow & { label: AssetLabel };

function useRows(account: SharedAccountView): AssetRow[] {
  const { list, describe } = useAccountAssets();
  const contracts = new Set([
    ...list.map(({ contract }) => contract),
    ...account.balances.map(({ asset }) => asset),
  ]);
  return [...contracts].map((asset) => ({
    asset,
    label: describe(asset),
    ...assetMoney(account, { asset }),
  }));
}

function amountWidth(value: string): React.CSSProperties {
  return { "--balance-width": value.length + 1 } as React.CSSProperties;
}

function QuickActions(properties: {
  account: SharedAccountView;
  hasMoney: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { account, hasMoney } = properties;
  return (
    <div className="tre-quick">
      {hasMoney ? (
        <>
          <Link
            className="balance-card__action-button"
            data-variant="primary"
            to={sharedAccountPaths.transfer(account.id)}
          >
            <ArrowUpRight />
            {translate("propose")}
          </Link>
          <Link
            className="balance-card__action-button"
            data-variant="outline"
            to={sharedAccountPaths.withdraw(account.id)}
          >
            <ArrowUpFromLine />
            {translate("withdraw")}
          </Link>
        </>
      ) : undefined}
      <Link
        className="balance-card__action-button"
        data-variant={hasMoney ? "outline" : "primary"}
        to={sharedAccountPaths.receive(account.id)}
      >
        <ArrowDownLeft />
        {translate("receive")}
      </Link>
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
  const rows = useRows(account);
  const { values } = dollarPortfolio(rows, (asset) => {
    const row = rows.find((item) => item.asset === asset);
    return getAssetUsdPrice(row?.label.dto?.assetId ?? asset);
  });
  const show = (value: string) => (hidden ? HIDDEN_AMOUNT : `$${value}`);
  return (
    <section className="tre-balance ui-card" data-verified="true">
      <Orbit />
      <div className="balance-card__summary">
        <div className="tre-row tre-balance-label">
          <span>{translate("portfolio")}</span>
          <span className="tre-fiat">{translate("est")}</span>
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
            icon={<RefreshCw size={ICON_SIZE} />}
          />
        </div>
        <div className="balance-card__amount-row">
          <h2
            className="balance-card__amount"
            style={amountWidth(hidden ? "" : values.total)}
          >
            {hidden ? (
              HIDDEN_AMOUNT
            ) : (
              <>
                $<BalanceAmount value={values.total} />
              </>
            )}
          </h2>
        </div>
      </div>
      {account.isClosed ? (
        <div className="tre-quick">
          <ExitLink account={account} />
        </div>
      ) : (
        <QuickActions
          account={account}
          hasMoney={rows.some(({ total }) => total > NO_STROOPS)}
        />
      )}
      <dl className="tre-breakdown">
        {(["available", "inRequests"] as const).map((key) => (
          <div key={key}>
            <dt>{translate(key)}</dt>
            <dd style={amountWidth(values[key])}>{show(values[key])}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function BalanceRow(properties: {
  account: SharedAccountView;
  row: AssetRow;
  hidden: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { account, row, hidden } = properties;
  const { ticker, name } = row.label;
  const label = translate("tokenSend", { asset: ticker });
  return (
    <tr>
      <th scope="row">
        <span className="tre-row">
          <AssetIcon asset={row.label} />
          <span>
            {ticker}
            <small className="tre-asset-name">{name}</small>
          </span>
        </span>
      </th>
      {COLUMNS.map((key) => {
        const text = hidden ? HIDDEN_AMOUNT : formatAmount(row[key]);
        return (
          <td
            key={key}
            style={{ "--cell-width": text.length } as React.CSSProperties}
          >
            <small>{translate(key)}</small>
            <bdi>{text}</bdi>
          </td>
        );
      })}
      <td>
        {row.total > NO_STROOPS && !account.isClosed ? (
          <Link
            className="tre-icon"
            title={label}
            aria-label={label}
            to={`${sharedAccountPaths.transfer(account.id)}?asset=${row.asset}`}
          >
            <ArrowUpRight size={ICON_SIZE} />
          </Link>
        ) : undefined}
      </td>
    </tr>
  );
}

export function BalanceTable(properties: {
  account: SharedAccountView;
  hidden: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { account, hidden } = properties;
  const { syncedAt } = useSharedAccounts();
  const rows = useRows(account);
  return (
    <section className="tre-assets ui-card">
      <div className="tre-bar">
        <h3>{translate("walletAssets")}</h3>
        <span>
          {syncedAt
            ? translate("lastUpdated", { time: formatMoment(syncedAt) })
            : translate("notSynced")}
        </span>
      </div>
      <table className="tre-balances" aria-label={translate("assets")}>
        <thead>
          <tr>
            {["asset", ...COLUMNS].map((key) => (
              <th scope="col" key={key}>
                {translate(key)}
              </th>
            ))}
            <th scope="col" aria-label={translate("propose")} />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <BalanceRow
              key={row.asset}
              account={account}
              row={row}
              hidden={hidden}
            />
          ))}
        </tbody>
      </table>
    </section>
  );
}
