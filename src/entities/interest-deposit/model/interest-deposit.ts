import { createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type SavedInterestDeposit = {
  assetId: string;
  chainIndex: number;
  account: string;
  blendPool: string;
  reserve: string;
  underlying: number;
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
  return `${record.blendPool}:${record.reserve}:${String(record.chainIndex)}:${record.account}`;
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
        state.items[existing] = action.payload;
        return;
      }
      state.items.push(action.payload);
    },
    replaceInterestDeposits: (
      state,
      action: PayloadAction<SavedInterestDeposit[]>,
    ) => {
      state.items = action.payload;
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
