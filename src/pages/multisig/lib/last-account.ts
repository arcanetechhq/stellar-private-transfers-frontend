import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import {
  requestsWaitingForMe,
  sharedAccountPaths,
} from "@/features/shared-accounts";

const LAST_ACCOUNT_KEY = "arcane-multisig-last-account";

export function rememberAccount(accountId: string): void {
  localStorage.setItem(LAST_ACCOUNT_KEY, accountId);
}

export function firstPage(
  accounts: readonly SharedAccountView[],
): string | undefined {
  const added = accounts.filter(({ status }) => status === "added");
  const last = localStorage.getItem(LAST_ACCOUNT_KEY);
  const account = added.find(({ id }) => id === last) ?? added.at(0);
  if (!account) {
    return undefined;
  }
  const waiting = requestsWaitingForMe(accounts);
  const isElsewhere =
    waiting.length > 0 &&
    waiting.every((item) => item.account.id !== account.id);
  return isElsewhere
    ? sharedAccountPaths.all
    : sharedAccountPaths.account(account.id);
}
