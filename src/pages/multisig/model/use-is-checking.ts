import { useSharedAccounts } from "@/features/shared-accounts";

export function useIsChecking(): boolean {
  return useSharedAccounts().syncedAt === undefined;
}
