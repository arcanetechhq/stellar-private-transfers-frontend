import { useMemo, useSyncExternalStore } from "react";
import {
  finishedRequestsOf,
  requestsWaitingForMe,
  type AccountRequest,
} from "../lib/waiting-requests";
import {
  getSharedAccountsState,
  subscribeSharedAccounts,
  type SharedAccountsState,
} from "./shared-accounts-store";

export function useSharedAccounts(): SharedAccountsState {
  return useSyncExternalStore(subscribeSharedAccounts, getSharedAccountsState);
}

export type SharedAccountNews = {
  waiting: AccountRequest[];
  outcomes: AccountRequest[];
};

export function useSharedAccountNews(): SharedAccountNews {
  const { accounts, wallet, seenOutcomes } = useSharedAccounts();
  return useMemo(
    () => ({
      waiting: requestsWaitingForMe(accounts),
      outcomes: wallet
        ? finishedRequestsOf(accounts, wallet).filter(
            ({ request }) => !seenOutcomes.includes(request.id),
          )
        : [],
    }),
    [accounts, wallet, seenOutcomes],
  );
}
