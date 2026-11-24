export {
  addInterestDeposit,
  interestDepositReducer,
  replaceInterestDeposits,
  resetInterestDeposits,
  selectInterestDepositHoldings,
  type InterestDepositHolding,
  type InterestDepositState,
  type SavedInterestDeposit,
} from "./model/interest-deposit";
export {
  loadInterestDeposits,
  saveInterestDeposits,
} from "./lib/persist-interest-deposit";
