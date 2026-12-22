import { useCallback, useMemo } from "react";
import { useGetAssetsQuery, type AssetDto } from "@/entities/asset";
import { selectCoinItems } from "@/entities/coin";
import { useWalletPrivateAddress } from "@/entities/private-address";
import { selectWalletPublicKey } from "@/entities/wallet";
import type { SwapParty } from "@/features/private-swap";
import { ZERO_STROOPS } from "@/shared/lib/privacy-sdk/constants";
import { stroopsToAmountInputString } from "@/shared/lib/stellar/stroops";
import { useAppSelector } from "@/store";

export type SwapAssetOption = {
  assetId: string;
  contract: string;
  logoUrl: string | null;
  balance: string;
};

function toOption(asset: AssetDto, party: SwapParty): SwapAssetOption[] {
  if (!asset.clientContract) {
    return [];
  }
  let total = ZERO_STROOPS;
  for (const coin of party.coins) {
    if (
      coin.status === "finalized" &&
      coin.assetId === asset.assetId &&
      coin.privateAddress === party.privateAddress
    ) {
      total += BigInt(coin.coin.value);
    }
  }
  return [
    {
      assetId: asset.assetId,
      contract: asset.clientContract,
      logoUrl: asset.logoUrl,
      balance: stroopsToAmountInputString(total),
    },
  ];
}

export function useSwapParty() {
  const walletPublicKey = useAppSelector(selectWalletPublicKey) ?? "";
  const coins = useAppSelector(selectCoinItems);
  const { privateAddressStpl1, ensureWalletScalar } = useWalletPrivateAddress();
  const { data } = useGetAssetsQuery();
  const party = useMemo(
    (): SwapParty => ({
      walletPublicKey,
      privateAddress: privateAddressStpl1,
      coins,
    }),
    [coins, privateAddressStpl1, walletPublicKey],
  );
  const assets = useMemo(
    () => (data ?? []).flatMap((asset) => toOption(asset, party)),
    [data, party],
  );
  const assetIdByContract = useCallback(
    (contract: string) =>
      data?.find((asset) => asset.clientContract === contract)?.assetId,
    [data],
  );
  return { party, assets, assetIdByContract, ensureWalletScalar };
}
