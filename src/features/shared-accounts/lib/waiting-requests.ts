import type {
  SharedAccountRequest,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";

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
  if (request.status !== "open") {
    return false;
  }
  if (request.canSend || request.canConfirm) {
    return true;
  }
  const me = myAddress(account);
  return request.canApprove && !(me && request.declinedBy.includes(me));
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

export function finishedRequestsOf(
  accounts: readonly SharedAccountView[],
  author: string,
): AccountRequest[] {
  return requestsOf(
    accounts,
    ({ request }) =>
      request.author === author && FINISHED_STATUSES.has(request.status),
  );
}
