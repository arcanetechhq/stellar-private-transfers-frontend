import { StellarWalletsKit } from "@creit-tech/stellar-wallets-kit/sdk";
import type { AssetDto } from "@/entities/asset";
import { STELLAR_NETWORK_PASSPHRASE } from "@/shared/stellar/horizon-server";
import { describeAsset } from "./describe-asset";

export type MemberWalletOptions = {
  assets: readonly AssetDto[];
  onSigned: () => void;
};

export function memberWallet(
  address: string,
  { assets, onSigned }: MemberWalletOptions,
) {
  return {
    signMessage: async (message: string): Promise<string> => {
      const { signedMessage } = await StellarWalletsKit.signMessage(message, {
        address,
        networkPassphrase: STELLAR_NETWORK_PASSPHRASE,
      });
      onSigned();
      return signedMessage;
    },
    describeAsset: (contract: string) => describeAsset(assets, contract),
  };
}
