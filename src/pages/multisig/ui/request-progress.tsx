import React, { useEffect, useState } from "react";
import { Clock3 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type {
  SharedAccountRequest,
  SharedAccountSendStage,
} from "@arcanetech/privacy-sdk-stellar";
import { showStoredAccounts, type Sending } from "@/features/shared-accounts";
import { Spinner } from "./primitives";

const SECOND_MS = 1000;
const REFRESH_MS = 2000;
const MINUTE = 60;
const ICON_SIZE = 13;
const STAGES: readonly SharedAccountSendStage[] = [
  "checking",
  "preparing",
  "proving",
  "rechecking",
  "submitting",
  "verifying",
];

const digits = (value: number): string => String(value).padStart(2, "0");

const secondsSince = (time: number): number =>
  Math.max(0, Math.floor((Date.now() - time) / SECOND_MS));

function useOpenTab(): void {
  useEffect(() => {
    const refresh = setInterval(() => {
      void showStoredAccounts().catch(() => {});
    }, REFRESH_MS);
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    globalThis.addEventListener("beforeunload", warn);
    return () => {
      clearInterval(refresh);
      globalThis.removeEventListener("beforeunload", warn);
    };
  }, []);
}

function ElapsedTime({ since }: { since: number }): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const [seconds, setSeconds] = useState(() => secondsSince(since));
  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds(secondsSince(since));
    }, SECOND_MS);
    return () => {
      clearInterval(timer);
    };
  }, [since]);
  return (
    <span
      className="gd-elapsed"
      role="timer"
      aria-label={translate("sending.elapsed")}
    >
      <Clock3 size={ICON_SIZE} aria-hidden="true" />
      {digits(Math.floor(seconds / MINUTE))}:{digits(seconds % MINUTE)}
    </span>
  );
}

function segmentOf(index: number, active: number): string {
  if (index === active) {
    return "current";
  }
  return index < active ? "complete" : "upcoming";
}

export function RequestProgress(properties: {
  sending: Sending;
  request: SharedAccountRequest;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { sending, request } = properties;
  useOpenTab();
  const options =
    request.kind === "team-change" ? { context: "change" } : undefined;
  const active = STAGES.indexOf(sending.stage);
  const step = active + 1;
  const label = translate("sending.step", { step, total: STAGES.length });
  const title = translate(`sending.${sending.stage}`, options);
  return (
    <div className="gd-controls">
      <div className="gd-execution-progress">
        <div className="gd-progress-heading">
          <div role="status" aria-atomic="true">
            <span>{label}</span> <strong>{title}</strong>
          </div>
          <ElapsedTime since={sending.startedAt} />
        </div>
        <div
          className="gd-progress-segments"
          role="progressbar"
          aria-label={translate("sending.label", options)}
          aria-valuemin={1}
          aria-valuemax={STAGES.length}
          aria-valuenow={step}
          aria-valuetext={`${label} · ${title}`}
        >
          {STAGES.map((stage, index) => (
            <span key={stage} data-segment={segmentOf(index, active)} />
          ))}
        </div>
        <span className="tre-muted">{translate("sending.stay", options)}</span>
      </div>
      <div className="tre-actions">
        <button type="button" className="tre-primary" disabled>
          <Spinner />
          {translate("action.send")}
        </button>
      </div>
    </div>
  );
}
