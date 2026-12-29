import React from "react";
import { ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import {
  sharedAccountPaths,
  useSharedAccounts,
} from "@/features/shared-accounts";
import { NO_STROOPS } from "@/shared/lib/stellar/stroops";
import { Skeleton } from "@/shared/ui/skeleton";
import { formatAmount, formatMoment, HIDDEN_AMOUNT } from "../lib/format";
import { useAccountAssets, type AssetLabel } from "../model/use-account-assets";
import { useAssetRows, type AssetRow } from "../model/use-asset-rows";
import { AssetIcon } from "./primitives";

const ICON_SIZE = 17;
const COLUMNS = ["total", "inRequests", "available"] as const;

function AssetName({ asset }: { asset: AssetLabel }): React.JSX.Element {
  return (
    <th scope="row">
      <span className="tre-row">
        <AssetIcon asset={asset} />
        <span>
          {asset.ticker}
          <small className="tre-asset-name">{asset.name}</small>
        </span>
      </span>
    </th>
  );
}

function HeaderCells(): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  return (
    <>
      {["asset", ...COLUMNS].map((key) => (
        <th scope="col" key={key}>
          {translate(key)}
        </th>
      ))}
    </>
  );
}

export function LoadingTable(): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { list } = useAccountAssets();
  return (
    <section
      className="tre-assets ui-card"
      aria-busy="true"
      data-passive="true"
    >
      <div className="tre-bar">
        <h3>{translate("walletAssets")}</h3>
      </div>
      <table className="tre-balances">
        <thead>
          <tr>
            <HeaderCells />
          </tr>
        </thead>
        <tbody>
          {list.map((asset) => (
            <tr key={asset.contract}>
              <AssetName asset={asset} />
              {COLUMNS.map((key) => (
                <td key={key}>
                  <Skeleton className="groups-loading-cell" />
                </td>
              ))}
              <td />
            </tr>
          ))}
        </tbody>
      </table>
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
  const label = translate("tokenSend", { asset: row.label.ticker });
  const canPropose = row.total > NO_STROOPS && !account.isClosed;
  return (
    <tr>
      <AssetName asset={row.label} />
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
        {canPropose ? (
          <Link
            className="tre-icon"
            title={label}
            aria-label={label}
            to={`${sharedAccountPaths.transfer(account.id)}?asset=${row.asset}`}
          >
            <ArrowUpRight size={ICON_SIZE} />
          </Link>
        ) : (
          <button
            type="button"
            className="tre-icon"
            title={label}
            aria-label={label}
            disabled
          >
            <ArrowUpRight size={ICON_SIZE} />
          </button>
        )}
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
  const rows = useAssetRows(account);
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
            <HeaderCells />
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
