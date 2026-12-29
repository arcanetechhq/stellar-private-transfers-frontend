import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { assetMoney } from "@/features/shared-accounts";
import type { PortfolioRow } from "../lib/portfolio";
import { useAccountAssets, type AssetLabel } from "./use-account-assets";

export type AssetRow = PortfolioRow & { label: AssetLabel };

export function useAssetRows(account: SharedAccountView): AssetRow[] {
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
