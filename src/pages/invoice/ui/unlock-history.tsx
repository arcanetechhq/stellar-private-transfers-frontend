import React, { useState } from "react";
import { History, Loader2, LockKeyhole } from "lucide-react";
import { useTranslation } from "react-i18next";

export function HistoryLoading(): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  return (
    <div
      className="pl-history-access ui-card"
      role="status"
      aria-busy="true"
    >
      <span className="pl-lock">
        <History size={21} aria-hidden="true" />
      </span>
      <div>
        <h2>{translate("history.title")}</h2>
        <p>{translate("loading")}</p>
      </div>
    </div>
  );
}

export function UnlockHistory(properties: {
  unlock: () => Promise<boolean>;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<"unlockError" | "clockSkew">();
  async function unlock(): Promise<void> {
    setBusy(true);
    setFailure(undefined);
    try {
      setFailure((await properties.unlock()) ? "clockSkew" : undefined);
    } catch {
      setFailure("unlockError");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="pl-history-access ui-card">
      <span className="pl-lock">
        <History size={21} aria-hidden="true" />
      </span>
      <div>
        <h2>{translate("history.title")}</h2>
        <p>{translate("history.unlockHint")}</p>
        {failure ? (
          <p role="alert">{translate(`history.${failure}`)}</p>
        ) : undefined}
      </div>
      <button
        type="button"
        className="pl-secondary"
        data-testid="history-unlock"
        disabled={busy}
        onClick={() => {
          void unlock();
        }}
      >
        {busy ? (
          <Loader2 className="animate-spin" size={17} />
        ) : (
          <LockKeyhole size={16} />
        )}
        {translate("history.unlock")}
      </button>
    </section>
  );
}
