import { useSharedAccounts } from "@/features/shared-accounts";

export function useWalletHint(): "hint.saving" | "hint.wallet" {
  const { hasSigned } = useSharedAccounts();
  return hasSigned ? "hint.saving" : "hint.wallet";
}
