import { isRelayApiError } from "@arcanetech/privacy-sdk-relay";
import {
  SharedAccountError,
  SharedAccountExchangeError,
} from "@arcanetech/privacy-sdk-stellar";
import { relayErrorKey } from "./relay-error-key";

export function sharedAccountErrorKey(
  error: unknown,
  other = "errors.unavailable",
): string {
  if (error instanceof SharedAccountError) {
    return `errors.${error.code}`;
  }
  if (error instanceof SharedAccountExchangeError) {
    return "errors.exchange";
  }
  if (isRelayApiError(error)) {
    return relayErrorKey(error.reason);
  }
  return other;
}

export function sharedAccountWarnings(error: unknown): readonly string[] {
  return error instanceof SharedAccountError ? error.warnings : [];
}
