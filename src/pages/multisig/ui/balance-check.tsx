import React, { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  refreshSharedAccounts,
  useSharedAccounts,
} from "@/features/shared-accounts";
import { Spinner } from "./primitives";

const DELAY_MS = 8000;
const ICON_SIZE = 16;

type Phase = "waiting" | "delayed" | "retrying";

export function BalanceCheck(): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { errorKey } = useSharedAccounts();
  const [phase, setPhase] = useState<Phase>("waiting");
  const isDelayed =
    phase === "delayed" || (phase === "waiting" && errorKey !== undefined);
  useEffect(() => {
    if (phase === "delayed") {
      return;
    }
    const timer = setTimeout(() => {
      setPhase("delayed");
    }, DELAY_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [phase]);
  const retry = async () => {
    setPhase("retrying");
    await refreshSharedAccounts();
    setPhase("delayed");
  };
  return (
    <div className="tre-bar groups-balance-check">
      <div className="tre-row tre-muted" role="status">
        {isDelayed ? undefined : <Spinner />}
        {translate(isDelayed ? "balanceDelay" : "balanceUpdating")}
      </div>
      {isDelayed ? (
        <button type="button" className="tre-secondary" onClick={retry}>
          <RefreshCw size={ICON_SIZE} aria-hidden="true" />
          {translate("tryAgain")}
        </button>
      ) : undefined}
    </div>
  );
}
