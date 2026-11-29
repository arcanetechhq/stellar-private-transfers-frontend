import { createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type SavedInterestDeposit = {
  assetId: string;
  chainIndex: number;
  account: string;
  blendPool?: string;
  reserve: string;
  underlying: number;
  txId?: string;
  recipient?: string;
  protocolId?: "blend" | "xccy";
  marketId?: string;
  lockedRate?: string;
  exitTime?: string;
  creditedPayout?: string;
  settleTx?: string;
  depositTx?: string;
};

export type InterestDepositHolding = {
  assetId: string;
  underlying: number;
};

export type InterestDepositState = {
  items: SavedInterestDeposit[];
};

const initialState: InterestDepositState = {
  items: [],
};

function interestDepositKey(record: SavedInterestDeposit): string {
  const protocol = record.protocolId ?? "blend";
  const market = record.marketId ?? record.blendPool;
  return `${protocol}:${market}:${record.reserve}:${String(record.chainIndex)}:${record.account}`;
}

function mergedInterestDeposit(
  previous: SavedInterestDeposit,
  next: SavedInterestDeposit,
): SavedInterestDeposit {
  return {
    assetId: next.assetId,
    chainIndex: next.chainIndex,
    account: next.account,
    ...keptBlendPool(next, previous),
    reserve: next.reserve,
    underlying: next.underlying,
    ...keptText({ key: "txId", next: next.txId, previous: previous.txId }),
    ...keptText({ key: "recipient", next: next.recipient, previous: previous.recipient }),
    ...keptText({ key: "marketId", next: next.marketId, previous: previous.marketId }),
    ...keptText({ key: "lockedRate", next: next.lockedRate, previous: previous.lockedRate }),
    ...keptText({ key: "exitTime", next: next.exitTime, previous: previous.exitTime }),
    ...keptText({
      key: "creditedPayout",
      next: next.creditedPayout,
      previous: previous.creditedPayout,
    }),
    ...keptText({ key: "settleTx", next: next.settleTx, previous: previous.settleTx }),
    ...keptText({ key: "depositTx", next: next.depositTx, previous: previous.depositTx }),
    ...keptProtocol(next.protocolId, previous.protocolId),
  };
}

function keptBlendPool(
  next: SavedInterestDeposit,
  previous: SavedInterestDeposit,
): Partial<SavedInterestDeposit> {
  if ((next.protocolId ?? previous.protocolId) === "xccy") {
    return {};
  }
  const blendPool = next.blendPool ?? previous.blendPool;
  return blendPool ? { blendPool } : {};
}

function keptText(input: {
  key:
    | "txId"
    | "recipient"
    | "marketId"
    | "lockedRate"
    | "exitTime"
    | "creditedPayout"
    | "settleTx"
    | "depositTx";
  next: string | undefined;
  previous: string | undefined;
}): Partial<SavedInterestDeposit> {
  const value = input.next || input.previous;
  return value ? { [input.key]: value } : {};
}

function keptProtocol(
  next: SavedInterestDeposit["protocolId"],
  previous: SavedInterestDeposit["protocolId"],
): Partial<SavedInterestDeposit> {
  const protocolId = next ?? previous;
  return protocolId ? { protocolId } : {};
}

const interestDepositSlice = createSlice({
  name: "interestDeposit",
  initialState,
  reducers: {
    addInterestDeposit: (
      state,
      action: PayloadAction<SavedInterestDeposit>,
    ) => {
      const key = interestDepositKey(action.payload);
      const existing = state.items.findIndex(
        (item) => interestDepositKey(item) === key,
      );
      if (existing !== -1) {
        const previous = state.items[existing];
        if (previous) {
          state.items[existing] = mergedInterestDeposit(previous, action.payload);
        }
        return;
      }
      state.items.push(action.payload);
    },
    replaceInterestDeposits: (
      state,
      action: PayloadAction<SavedInterestDeposit[]>,
    ) => {
      const previous = [...state.items];
      state.items = action.payload.map((item) => {
        const saved = previous.find((entry) => entry.account === item.account);
        return saved ? mergedInterestDeposit(saved, item) : item;
      });
    },
    resetInterestDeposits: (state) => {
      state.items = [];
    },
  },
});

export const {
  addInterestDeposit,
  replaceInterestDeposits,
  resetInterestDeposits,
} = interestDepositSlice.actions;

export const interestDepositReducer = interestDepositSlice.reducer;

export const selectSavedInterestDeposits = (state: {
  interestDeposit: InterestDepositState;
}): SavedInterestDeposit[] => state.interestDeposit.items;

export const selectInterestDepositHoldings = createSelector(
  [
    (state: { interestDeposit: InterestDepositState }) =>
      state.interestDeposit.items,
  ],
  (items): InterestDepositHolding[] =>
    items.map((item) => ({
      assetId: item.assetId,
      underlying: item.underlying,
    })),
);
