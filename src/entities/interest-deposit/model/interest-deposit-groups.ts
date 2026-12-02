import type { SavedInterestDeposit } from "./interest-deposit";

export type InterestDepositGroup = {
  protocolId: "blend" | "xccy";
  assetId: string;
  instrument: string;
  amount: number;
  positions: SavedInterestDeposit[];
};

export function openInterestDeposits(
  items: SavedInterestDeposit[],
): SavedInterestDeposit[] {
  return items.filter((item) => item.underlying !== 0);
}

export function groupInterestDeposits(
  items: SavedInterestDeposit[],
): InterestDepositGroup[] {
  const groups = new Map<string, InterestDepositGroup>();
  for (const item of items) {
    const protocolId = item.protocolId ?? "blend";
    const key = `${protocolId}:${item.assetId}`;
    const existing = groups.get(key);
    if (!existing) {
      groups.set(key, {
        protocolId,
        assetId: item.assetId,
        instrument: item.assetId.toUpperCase(),
        amount: item.underlying,
        positions: [item],
      });
      continue;
    }
    existing.amount += item.underlying;
    existing.positions.push(item);
  }
  return [...groups.values()];
}

export function filterInterestDepositGroups<
  Group extends InterestDepositGroup & { instrumentName?: string },
>(input: {
  groups: Group[];
  protocolId: string;
  assetId: string;
  query: string;
}): Group[] {
  const query = input.query.trim().toLowerCase();
  return input.groups.filter((group) =>
    matchesGroup({ group, protocolId: input.protocolId, assetId: input.assetId, query }),
  );
}

function matchesGroup(input: {
  group: InterestDepositGroup & { instrumentName?: string };
  protocolId: string;
  assetId: string;
  query: string;
}): boolean {
  if (input.protocolId && input.group.protocolId !== input.protocolId) {
    return false;
  }
  if (input.assetId && input.group.assetId !== input.assetId) {
    return false;
  }
  if (input.query.length === 0) {
    return true;
  }
  const instrument = input.group.instrument.toLowerCase();
  const name = input.group.instrumentName?.toLowerCase() ?? "";
  return instrument.includes(input.query) || name.includes(input.query);
}
