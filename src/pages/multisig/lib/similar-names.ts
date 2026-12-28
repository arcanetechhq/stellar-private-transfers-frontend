import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";

const comparable = (name: string): string =>
  name.trim().normalize("NFKC").toLowerCase().replaceAll(/\s+/gu, " ");

export function accountWithSameName(
  account: SharedAccountView,
  accounts: readonly SharedAccountView[],
): SharedAccountView | undefined {
  const names = new Set([
    comparable(account.name),
    comparable(account.teamName),
  ]);
  return accounts.find(
    (other) =>
      other.id !== account.id &&
      other.status === "added" &&
      [other.name, other.teamName].some((name) => names.has(comparable(name))),
  );
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function nameMarkers(
  accounts: readonly SharedAccountView[],
): ReadonlyMap<string, string> {
  const idsByName = new Map<string, string[]>();
  for (const { id, name } of accounts) {
    const key = comparable(name);
    idsByName.set(key, [...(idsByName.get(key) ?? []), id]);
  }
  const repeated = [...idsByName.values()].filter((ids) => ids.length > 1);
  return new Map(
    repeated.flatMap((ids) =>
      ids
        .toSorted()
        .map((id, index) => [id, LETTERS[index] ?? String(index + 1)] as const),
    ),
  );
}
