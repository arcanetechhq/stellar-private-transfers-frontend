import type { AssetWithTrustline } from "@/entities/asset";
import { computeDepositSpendableBalanceStroops } from "@/shared/lib/deposit/compute-deposit-spendable-balance";

export function catalogAssetMatchesInvoice(
  clientContract: string | null | undefined,
  invoiceAsset: string,
): boolean {
  return (clientContract ?? "") === invoiceAsset;
}

export type SelectedPayAsset = {
  assetId: string;
  clientContract: string | null;
  decimals: number | null | undefined;
  balanceStroops: bigint;
};

export function selectedPublicPayAssetFromTrustlines(
  assets: readonly AssetWithTrustline[],
  invoiceAsset: string,
): SelectedPayAsset | undefined {
  const matched = assets.find((asset) =>
    catalogAssetMatchesInvoice(asset.clientContract, invoiceAsset),
  );
  if (!matched) {
    return;
  }
  return {
    assetId: matched.assetId,
    clientContract: matched.clientContract,
    decimals: matched.decimals,
    balanceStroops: computeDepositSpendableBalanceStroops(
      matched,
      matched.balance,
    ),
  };
}

export function publicPayBalancesReady(
  assets: readonly AssetWithTrustline[],
  invoiceAsset: string,
): boolean {
  const matched = assets.find((asset) =>
    catalogAssetMatchesInvoice(asset.clientContract, invoiceAsset),
  );
  if (!matched) {
    return true;
  }
  if (matched.trustlineStatus === "loading") {
    return false;
  }
  return !(
    matched.trustlineStatus === "native" && matched.balance === undefined
  );
}
