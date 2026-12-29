import { readClientEnvironment } from "@/shared/lib/privacy-sdk/read-client-environment.js";
import {
  createFailureReporter,
  type FailureReport,
  type FailureStep,
} from "./create-failure-reporter";

const VISIT_LENGTH = 8;

async function send(url: string, report: FailureReport): Promise<void> {
  try {
    await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(report),
      keepalive: true,
    });
  } catch {
    return;
  }
}

function connectReporter(): (step: FailureStep, failure: unknown) => void {
  const url = readClientEnvironment("VITE_ERROR_REPORT_URL");
  if (!url) {
    return () => {};
  }
  return createFailureReporter({
    version: readClientEnvironment("VITE_BUILD_VERSION") ?? "unknown",
    visit: crypto.randomUUID().slice(0, VISIT_LENGTH),
    now: Date.now,
    send: (report) => void send(url, report),
  });
}

const report = connectReporter();

export function reportFailure(step: FailureStep, failure: unknown): void {
  try {
    report(step, failure);
  } catch {
    return;
  }
}

export function reportPageFailures(): void {
  globalThis.addEventListener("error", (event) => {
    reportFailure("page", event.error ?? event.message);
  });
  globalThis.addEventListener("unhandledrejection", (event) => {
    reportFailure("page", event.reason);
  });
}
