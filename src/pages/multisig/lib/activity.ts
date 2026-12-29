import type {
  SharedAccountDeposit,
  SharedAccountRequest,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";
import { currentTeam } from "./team-change";
import type { TeamDraft } from "./team-rules";

export type HistoryItem =
  | { kind: "request"; request: SharedAccountRequest; time: number }
  | { kind: "deposit"; deposit: SharedAccountDeposit; time: number };

const madeAt = ({ createdAt }: SharedAccountRequest): number => createdAt ?? 0;

export function openRequests(
  account: SharedAccountView,
): SharedAccountRequest[] {
  return account.requests
    .filter(({ status }) => status === "open")
    .toReversed()
    .toSorted((left, right) => madeAt(right) - madeAt(left));
}

export function closedTime({
  receipt,
  closedAt,
}: SharedAccountRequest): number | undefined {
  return receipt?.time ?? closedAt;
}

export function accountHistory(
  account: SharedAccountView,
  now: number,
): HistoryItem[] {
  let last = 0;
  const requests = account.requests
    .filter(({ status }) => status !== "open" || !account.isMember)
    .map((request) => {
      last = Math.min(closedTime(request) ?? last, now);
      return { kind: "request" as const, request, time: last };
    });
  const deposits = account.deposits.map((deposit) => ({
    kind: "deposit" as const,
    deposit,
    time: deposit.receipt?.time ?? 0,
  }));
  return [...requests, ...deposits]
    .toReversed()
    .toSorted((left, right) => right.time - left.time);
}

export type RequestStage =
  | "sending"
  | "ready"
  | "confirming"
  | "open"
  | "done"
  | "cancelled"
  | "declined"
  | "expired"
  | "outdated"
  | "invalid"
  | "closed";

export function requestStage(request: SharedAccountRequest): RequestStage {
  if (request.status !== "open") {
    return request.status;
  }
  if (request.sendingBy !== undefined) {
    return "sending";
  }
  const isConfirmed =
    !request.newTeam ||
    request.confirmedBy.length >= request.newTeam.members.length;
  if (!isConfirmed) {
    return "confirming";
  }
  const isApproved =
    request.approvalsNeeded > 0 &&
    request.approvedBy.length >= request.approvalsNeeded;
  return isApproved ? "ready" : "open";
}

function teamToJoin(
  account: SharedAccountView,
  wallet: string,
): TeamDraft | undefined {
  return account.requests.find(
    ({ status, newTeam }) =>
      status === "open" && newTeam?.members.includes(wallet),
  )?.newTeam;
}

export function isJoining(account: SharedAccountView, wallet: string): boolean {
  return !account.isMember && teamToJoin(account, wallet) !== undefined;
}

export function isFormer(account: SharedAccountView, wallet: string): boolean {
  return !account.isMember && teamToJoin(account, wallet) === undefined;
}

export function invitedTeam(
  account: SharedAccountView,
  wallet: string,
): TeamDraft | undefined {
  return account.team ? currentTeam(account) : teamToJoin(account, wallet);
}
