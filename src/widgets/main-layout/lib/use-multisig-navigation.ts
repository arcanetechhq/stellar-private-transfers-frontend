import { useMemo } from "react";
import { ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  areSharedAccountsAvailable,
  sharedAccountPaths,
  useSharedAccountNews,
} from "@/features/shared-accounts";

export function useMultisigNavigation() {
  const { t: translate } = useTranslation("navigation");
  const { waiting } = useSharedAccountNews();
  const badgeCount = waiting.length;
  return useMemo(
    () =>
      areSharedAccountsAvailable()
        ? [
            {
              name: translate("multisig"),
              icon: ShieldCheck,
              href: sharedAccountPaths.home,
              badgeCount,
            },
          ]
        : [],
    [translate, badgeCount],
  );
}
