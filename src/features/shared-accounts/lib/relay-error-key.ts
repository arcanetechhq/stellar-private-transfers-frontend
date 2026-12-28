const RELAY_ERROR_KEYS = new Map([
  ["kyt_rejected", "errors.compliance"],
  ["settlement_timed_out", "errors.notConfirmed"],
  ["simulation_failed", "errors.refused"],
  ["transaction_failed", "errors.refused"],
]);

export function relayErrorKey(reason: string): string {
  return RELAY_ERROR_KEYS.get(reason) ?? "errors.relayer";
}
