import { useMemo } from "react";
import { useAppSelector } from "@/store";
import { getAssetUsdPrice, useGetAssetsQuery } from "@/entities/asset";
import {
  selectFirstPrivateAddressWithFinalizedCoins,
  selectFinalizedAggregatesForPrivateAddress,
} from "@/entities/coin";
import { selectInterestDepositHoldings } from "@/entities/interest-deposit";
import {
  selectDefaultNonce,
  selectOwnPrivateAddresses,
  selectPrivateAddressByNonce,
} from "@/entities/private-address";
import { getRequiredPrivacyPoolContractId } from "@/shared/stellar/stellar-network-environment";
import { overviewPrivateAssetRows } from "./private-asset-row-holding";
import { useInterestDepositScan } from "@/features/place-interest-deposit";

export function usePrivateAssetTableModel() {
  useInterestDepositScan();
  const defaultNonce = useAppSelector(selectDefaultNonce);
  const selectedPrivateAddress = useAppSelector((state) =>
    selectPrivateAddressByNonce(defaultNonce ?? "")(
      state,
    )?.privateAddress.trim(),
  );
  const fallbackPrivateAddress = useAppSelector((state) =>
    selectFirstPrivateAddressWithFinalizedCoins(
      state,
      selectOwnPrivateAddresses(state),
    ),
  );
  const selectedAggregates = useAppSelector((state) =>
    selectFinalizedAggregatesForPrivateAddress(state, selectedPrivateAddress),
  );
  const fallbackAggregates = useAppSelector((state) =>
    selectFinalizedAggregatesForPrivateAddress(state, fallbackPrivateAddress),
  );
  const useFallbackAggregates =
    selectedAggregates.length === 0 && fallbackAggregates.length > 0;
  const effectivePrivateAddress = useFallbackAggregates
    ? fallbackPrivateAddress
    : selectedPrivateAddress;
  const aggregates = useFallbackAggregates
    ? fallbackAggregates
    : selectedAggregates;
  const { data: assetCatalog } = useGetAssetsQuery();
  const interestDeposits = useAppSelector(selectInterestDepositHoldings);

  const aggregatesWithZeroAssets = useMemo(() => {
    return overviewPrivateAssetRows({
      aggregates,
      catalogAssetIds: assetCatalog?.map((asset) => asset.assetId) ?? [],
      poolContract: getRequiredPrivacyPoolContractId(),
      interestDeposits,
    });
  }, [aggregates, assetCatalog, interestDeposits]);

  const assetMetaById = useMemo(() => {
    const map = new Map<string, { name: string; logoUrl: string | null }>();
    if (!assetCatalog) {
      return map;
    }
    for (const dto of assetCatalog) {
      map.set(dto.assetId, { name: dto.name, logoUrl: dto.logoUrl });
    }
    return map;
  }, [assetCatalog]);

  const assetUsdPriceById = useMemo(() => {
    const map = new Map<string, number>();
    if (!assetCatalog) {
      return map;
    }
    for (const dto of assetCatalog) {
      map.set(dto.assetId, getAssetUsdPrice(dto.assetId));
    }
    return map;
  }, [assetCatalog]);

  return {
    effectivePrivateAddress,
    aggregatesWithZeroAssets,
    assetMetaById,
    assetUsdPriceById,
  };
}
