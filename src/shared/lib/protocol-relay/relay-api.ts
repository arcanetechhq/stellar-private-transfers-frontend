import {
  createRelayApi as createRelayTransport,
  resolveRelayOrigin,
  type RelayApi,
  type RelayRuntimeConfig,
} from "@arcanetech/privacy-sdk-relay";
import { readClientEnvironment } from "@/shared/lib/privacy-sdk/read-client-environment.js";
import { resendUntilAnswered } from "./resend-until-answered.js";

const ANSWER_TIMEOUT_MS = 30_000;

const fetchWithTimeout: typeof globalThis.fetch = (url, init) =>
  globalThis.fetch(url, {
    ...init,
    signal: AbortSignal.timeout(ANSWER_TIMEOUT_MS),
  });

export function readRelayRuntimeConfig(): RelayRuntimeConfig | undefined {
  const origin = resolveRelayOrigin(
    readClientEnvironment("VITE_RELAY_API_ORIGIN"),
  );
  if (!origin) {
    return undefined;
  }
  return { origin };
}

export function createRelayApi(input?: { origin?: string }): RelayApi | undefined {
  const origin = resolveRelayOrigin(
    input?.origin ?? readClientEnvironment("VITE_RELAY_API_ORIGIN"),
  );
  if (!origin) {
    return undefined;
  }
  const transport = createRelayTransport({ origin, fetch: fetchWithTimeout });
  return {
    ...transport,
    createRequest: (relayPackage) =>
      resendUntilAnswered(() => transport.createRequest(relayPackage)),
  };
}
