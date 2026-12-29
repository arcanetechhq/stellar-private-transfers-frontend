import React, { useEffect, useState } from "react";
import { Clock3 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { showStoredAccounts } from "@/features/shared-accounts";

const SECOND_MS = 1000;
const REFRESH_MS = 2000;
const MINUTE = 60;
const ICON_SIZE = 13;

const digits = (value: number): string => String(value).padStart(2, "0");

export function RequestProgress(): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const timer = setInterval(() => {
      setSeconds(Math.floor((performance.now() - start) / SECOND_MS));
    }, SECOND_MS);
    const refresh = setInterval(() => {
      void showStoredAccounts().catch(() => {});
    }, REFRESH_MS);
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    globalThis.addEventListener("beforeunload", warn);
    return () => {
      clearInterval(timer);
      clearInterval(refresh);
      globalThis.removeEventListener("beforeunload", warn);
    };
  }, []);
  return (
    <div className="gd-execution-progress">
      <div className="gd-progress-heading">
        <div role="status" aria-atomic="true">
          <strong>{translate("executing")}</strong>
        </div>
        <span
          className="gd-elapsed"
          role="timer"
          aria-label={translate("elapsed")}
        >
          <Clock3 size={ICON_SIZE} aria-hidden="true" />
          {digits(Math.floor(seconds / MINUTE))}:{digits(seconds % MINUTE)}
        </span>
      </div>
      <div className="gd-progress-segments" aria-hidden="true">
        <span data-segment="current" />
      </div>
      <span className="tre-muted">{translate("keepOpen")}</span>
    </div>
  );
}
