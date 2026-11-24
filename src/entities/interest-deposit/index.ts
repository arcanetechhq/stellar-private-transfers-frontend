export {
  addInterestDeposit,
  interestDepositReducer,
  replaceInterestDeposits,
  resetInterestDeposits,
  selectInterestDepositHoldings,
  selectSavedInterestDeposits,
  type InterestDepositHolding,
  type InterestDepositState,
  type SavedInterestDeposit,
} from "./model/interest-deposit";
export {
  loadInterestDeposits,
  saveInterestDeposits,
} from "./lib/persist-interest-deposit";
