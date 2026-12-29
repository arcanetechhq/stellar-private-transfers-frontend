import type {
  SharedAccountRequest,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";

import { requestMoneyIssue } from "./request-money";

export type AccountRequest = {
  account: SharedAccountView;
  request: SharedAccountRequest;
};

const FINISHED_STATUSES: ReadonlySet<SharedAccountRequest["status"]> = new Set([
  "done",
  "declined",
  "expired",
  "outdated",
  "invalid",
]);

export function myAddress(account: SharedAccountView): string | undefined {
  return account.team?.members.find((member) => member.isMe)?.address;
}

export function needsMe(
  account: SharedAccountView,
  request: SharedAccountRequest,
): boolean {
  if (request.status !== "open" || request.sendingBy !== undefined) {
    return false;
  }
  if (request.canConfirm) {
    return true;
  }
  if (request.canSend) {
    return requestMoneyIssue(account, request) !== "notEnough";
  }
  const me = myAddress(account);
  const isAnswered = request.willApprove || !request.canApprove;
  return !isAnswered && !(me && request.declinedBy.includes(me));
}

function requestsOf(
  accounts: readonly SharedAccountView[],
  matches: (item: AccountRequest) => boolean,
): AccountRequest[] {
  return accounts
    .filter((account) => account.status === "added")
    .flatMap((account) =>
      account.requests.map((request) => ({ account, request })),
    )
    .filter((item) => matches(item));
}

export function requestsWaitingForMe(
  accounts: readonly SharedAccountView[],
): AccountRequest[] {
  return requestsOf(accounts, ({ account, request }) =>
    needsMe(account, request),
  );
}

export function readyAfterMyApproval(
  before: readonly SharedAccountView[],
  after: readonly SharedAccountView[],
): AccountRequest[] {
  const promised = new Set(
    requestsOf(before, ({ request }) => request.willApprove).map(
      ({ request }) => request.id,
    ),
  );
  return requestsOf(
    after,
    ({ request }) =>
      promised.has(request.id) &&
      !request.willApprove &&
      request.canSend &&
      request.sendingBy === undefined,
  );
}

export function wasRemovedBy(
  { status, formerTeam, newTeam }: SharedAccountRequest,
  wallet: string,
): boolean {
  return (
    status === "done" &&
    newTeam !== undefined &&
    !newTeam.members.includes(wallet) &&
    formerTeam?.members.includes(wallet) === true
  );
}

export function finishedRequestsOf(
  accounts: readonly SharedAccountView[],
  wallet: string,
): AccountRequest[] {
  return requestsOf(
    accounts,
    ({ request }) =>
      wasRemovedBy(request, wallet) ||
      (request.author === wallet && FINISHED_STATUSES.has(request.status)),
  );
}
