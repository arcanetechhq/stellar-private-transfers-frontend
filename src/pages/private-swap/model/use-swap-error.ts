import { useCallback } from "react";
import { useTranslation } from "react-i18next";

export function useSwapErrorText(): (error: unknown) => string {
  const { t: translate, i18n } = useTranslation("swap");
  return useCallback(
    (error) => {
      const message = error instanceof Error ? error.message : String(error);
      return i18n.exists(`swap:errors.${message}`)
        ? translate(`errors.${message}`)
        : translate("errors.generic", { message });
    },
    [i18n, translate],
  );
}
