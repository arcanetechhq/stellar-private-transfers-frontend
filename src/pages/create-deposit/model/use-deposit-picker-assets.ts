import { useAssetsWithTrustlines } from "@/entities/asset";

export function useDepositPickerAssets(publicKey: string | undefined) {
  const { assets } = useAssetsWithTrustlines(publicKey);
  return assets;
}
