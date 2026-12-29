import { failureReason } from "./failure-reason";
import { failureText } from "./failure-text";
import { redactSecrets } from "./redact-secrets";

const MAX_TEXT_LENGTH = 1500;
const MAX_REPORTS = 50;
const SAME_REPORT_PAUSE_MS = 30_000;

export type FailureStep =
  | "claim"
  | "connect"
  | "deposit"
  | "interest"
  | "invoice"
  | "multisig"
  | "multisig-sync"
  | "page"
  | "register"
  | "setup"
  | "start"
  | "transfer"
  | "withdraw";

export type FailureReport = {
  step: FailureStep;
  reason: string;
  text: string;
  version: string;
  visit: string;
};

export function createFailureReporter(settings: {
  version: string;
  visit: string;
  now: () => number;
  send: (report: FailureReport) => void;
}): (step: FailureStep, failure: unknown) => void {
  const sentAt = new Map<string, number>();
  const reported = new WeakSet<object>();
  let count = 0;
  return (step, failure) => {
    if (typeof failure === "object" && failure !== null) {
      if (reported.has(failure)) {
        return;
      }
      reported.add(failure);
    }
    const text = redactSecrets(failureText(failure)).slice(0, MAX_TEXT_LENGTH);
    const key = `${step} ${text}`;
    const now = settings.now();
    const last = sentAt.get(key);
    const isRepeated = last !== undefined && now - last < SAME_REPORT_PAUSE_MS;
    if (isRepeated || count >= MAX_REPORTS) {
      return;
    }
    sentAt.set(key, now);
    count += 1;
    settings.send({
      step,
      reason: failureReason(failure) ?? "unknown",
      text,
      version: settings.version,
      visit: settings.visit,
    });
  };
}
