import { useSharedAccounts } from "@/features/shared-accounts";

export function useIsChecking(): boolean {
  const { isFirstLook, errorKey } = useSharedAccounts();
  return isFirstLook && errorKey === undefined;
}
