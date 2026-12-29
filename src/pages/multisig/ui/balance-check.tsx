import React, { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { refreshSharedAccounts } from "@/features/shared-accounts";
import { Spinner } from "./primitives";

const DELAY_MS = 8000;
const ICON_SIZE = 16;

export function BalanceCheck(): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const [isDelayed, setIsDelayed] = useState(false);
  useEffect(() => {
    if (isDelayed) {
      return;
    }
    const timer = setTimeout(() => {
      setIsDelayed(true);
    }, DELAY_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [isDelayed]);
  return (
    <div className="tre-bar groups-balance-check">
      <div className="tre-row tre-muted" role="status">
        {isDelayed ? undefined : <Spinner />}
        {translate(isDelayed ? "balanceDelay" : "balanceUpdating")}
      </div>
      {isDelayed ? (
        <button
          type="button"
          className="tre-secondary"
          onClick={() => {
            setIsDelayed(false);
            void refreshSharedAccounts();
          }}
        >
          <RefreshCw size={ICON_SIZE} aria-hidden="true" />
          {translate("tryAgain")}
        </button>
      ) : undefined}
    </div>
  );
}
