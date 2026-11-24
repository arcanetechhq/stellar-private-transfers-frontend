export type PrivateAssetHolding = {
  assetId: string;
  noteBalance: number;
  interestDepositUnderlying: number;
};

export function privateAssetRowAmount(holding: PrivateAssetHolding): number {
  return holding.noteBalance;
}

export function privateAssetRowPath(input: {
  assetId: string;
  noteBalance: number;
  hasRemainingInterestDeposit: boolean;
}): string {
  if (input.noteBalance > 0 || !input.hasRemainingInterestDeposit) {
    return `/create-transfer?assetId=${encodeURIComponent(input.assetId)}`;
  }
  return `/place?assetId=${encodeURIComponent(input.assetId)}`;
}

const PLACEMENT_PATH = "/place?";

export function privateAssetRowView(input: PrivateAssetHolding & {
  hasRemainingInterestDeposit: boolean;
}): { amount: number; openPath: string; opensPlacement: boolean } {
  const amount = privateAssetRowAmount(input);
  const openPath = privateAssetRowPath({
    assetId: input.assetId,
    noteBalance: amount,
    hasRemainingInterestDeposit: input.hasRemainingInterestDeposit,
  });
  return {
    amount,
    openPath,
    opensPlacement: openPath.startsWith(PLACEMENT_PATH),
  };
}

export type InterestDepositOnRow = {
  assetId: string;
  underlying: number;
};

export type OverviewPrivateAssetRow = {
  assetId: string;
  poolContract: string;
  totalAmountDisplay: number;
  hasRemainingInterestDeposit: boolean;
  interestDepositUnderlying: number;
};

type NoteAggregate = {
  assetId: string;
  poolContract: string;
  totalAmountDisplay: number;
};

function underlyingByAsset(deposits: InterestDepositOnRow[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const deposit of deposits) {
    const current = totals.get(deposit.assetId) ?? 0;
    totals.set(deposit.assetId, current + deposit.underlying);
  }
  return totals;
}

function overviewRow(input: {
  assetId: string;
  poolContract: string;
  noteBalance: number;
  deposits: Map<string, number>;
}): OverviewPrivateAssetRow {
  const underlying = input.deposits.get(input.assetId);
  return {
    assetId: input.assetId,
    poolContract: input.poolContract,
    totalAmountDisplay: privateAssetRowAmount({
      assetId: input.assetId,
      noteBalance: input.noteBalance,
      interestDepositUnderlying: underlying ?? 0,
    }),
    hasRemainingInterestDeposit: underlying !== undefined,
    interestDepositUnderlying: underlying ?? 0,
  };
}

function rememberOverviewRow(
  rows: Map<string, OverviewPrivateAssetRow>,
  row: OverviewPrivateAssetRow,
): void {
  if (!rows.has(row.assetId)) {
    rows.set(row.assetId, row);
  }
}

export function overviewPrivateAssetRows(input: {
  aggregates: NoteAggregate[];
  catalogAssetIds: string[];
  poolContract: string;
  interestDeposits: InterestDepositOnRow[];
}): OverviewPrivateAssetRow[] {
  const deposits = underlyingByAsset(input.interestDeposits);
  const rows = new Map<string, OverviewPrivateAssetRow>();
  for (const aggregate of input.aggregates) {
    rememberOverviewRow(
      rows,
      overviewRow({
        assetId: aggregate.assetId,
        poolContract: aggregate.poolContract,
        noteBalance: aggregate.totalAmountDisplay,
        deposits,
      }),
    );
  }
  for (const assetId of input.catalogAssetIds) {
    rememberOverviewRow(
      rows,
      overviewRow({
        assetId,
        poolContract: input.poolContract,
        noteBalance: 0,
        deposits,
      }),
    );
  }
  for (const assetId of deposits.keys()) {
    rememberOverviewRow(
      rows,
      overviewRow({
        assetId,
        poolContract: input.poolContract,
        noteBalance: 0,
        deposits,
      }),
    );
  }
  return [...rows.values()].toSorted((left, right) =>
    left.assetId.localeCompare(right.assetId),
  );
}

function noteBalanceFor(
  aggregates: Array<{ assetId: string; totalAmountDisplay: number }>,
  assetId: string,
): number {
  const match = aggregates.find((row) => row.assetId === assetId);
  return match?.totalAmountDisplay ?? 0;
}

function hiddenFromPoolPickers(input: {
  aggregates: Array<{ assetId: string; totalAmountDisplay: number }>;
  interestDeposits: Array<{ assetId: string }>;
}): Set<string> {
  const hidden = new Set<string>();
  for (const deposit of input.interestDeposits) {
    if (noteBalanceFor(input.aggregates, deposit.assetId) <= 0) {
      hidden.add(deposit.assetId);
    }
  }
  return hidden;
}

function withoutRate<T extends { assetId: string }>(asset: T): T {
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(asset)) {
    if (key === "annualPercent" || key === "rate") {
      continue;
    }
    next[key] = value;
  }
  return next as T;
}

export function assetsForPoolPickers<T extends { assetId: string }>(input: {
  assets: T[];
  aggregates: Array<{ assetId: string; totalAmountDisplay: number }>;
  interestDeposits: Array<{ assetId: string }>;
}): T[] {
  const hidden = hiddenFromPoolPickers(input);
  return input.assets
    .filter((asset) => !hidden.has(asset.assetId))
    .map((asset) => withoutRate(asset));
}
