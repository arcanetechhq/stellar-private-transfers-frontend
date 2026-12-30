import { useSharedAccounts } from "@/features/shared-accounts";

export function useWalletHint(isTeamChange = false): string {
  const { hasSigned } = useSharedAccounts();
  if (hasSigned) {
    return "hint.saving";
  }
  return isTeamChange ? "hint.walletTeam" : "hint.wallet";
}
