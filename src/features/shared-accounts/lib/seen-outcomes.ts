const KEY_PREFIX = "arcane-shared-account-outcomes-v1:";
const MAX_KEPT = 200;

export function readSeenOutcomes(wallet: string): string[] {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(KEY_PREFIX + wallet) ?? "[]",
    );
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

export function rememberSeenOutcomes(
  wallet: string,
  requestIds: readonly string[],
): string[] {
  const seen = [...new Set([...readSeenOutcomes(wallet), ...requestIds])].slice(
    -MAX_KEPT,
  );
  try {
    localStorage.setItem(KEY_PREFIX + wallet, JSON.stringify(seen));
  } catch {
    return seen;
  }
  return seen;
}
