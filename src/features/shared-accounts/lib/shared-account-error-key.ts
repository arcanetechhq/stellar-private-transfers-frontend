import {
  SharedAccountError,
  SharedAccountExchangeError,
} from "@arcanetech/privacy-sdk-stellar";

export function sharedAccountErrorKey(error: unknown): string {
  if (error instanceof SharedAccountError) {
    return `errors.${error.code}`;
  }
  if (error instanceof SharedAccountExchangeError) {
    return "errors.exchange";
  }
  return "errors.unavailable";
}

export function sharedAccountWarnings(error: unknown): readonly string[] {
  return error instanceof SharedAccountError ? error.warnings : [];
}
