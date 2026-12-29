import { readClientEnvironment } from "@/shared/lib/privacy-sdk/read-client-environment.js";
import {
  createFailureReporter,
  type FailureReport,
  type FailureStep,
} from "./create-failure-reporter";
import { errorReportUrl } from "./error-report-url";

const HEX = 16;

function randomVisit(): string {
  return crypto.getRandomValues(new Uint32Array(1))[0].toString(HEX);
}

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
  const url = errorReportUrl({
    url: readClientEnvironment("VITE_ERROR_REPORT_URL"),
    networkPassphrase: readClientEnvironment("VITE_STELLAR_NETWORK_PASSPHRASE"),
  });
  if (!url) {
    return () => {};
  }
  return createFailureReporter({
    version: readClientEnvironment("VITE_BUILD_VERSION") ?? "unknown",
    visit: randomVisit(),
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
