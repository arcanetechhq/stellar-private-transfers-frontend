import type {
  SharedAccountRequest,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";

import { closedTime } from "./closed-time";

export type Voter = { address: string; index: number | undefined };

function teamAtClosing(
  { team, requests }: Pick<SharedAccountView, "team" | "requests">,
  request: SharedAccountRequest,
): { members: readonly string[] } | undefined {
  const time = closedTime(request);
  const changes = requests.filter(
    ({ kind, status }) => kind === "team-change" && status === "done",
  );
  const isKnown = changes.every((change) => closedTime(change) !== undefined);
  if (time === undefined || !isKnown || request.status === "outdated") {
    return undefined;
  }
  const [next] = changes
    .filter((change) => (closedTime(change) ?? 0) > time)
    .toSorted(
      (left, right) => (closedTime(left) ?? 0) - (closedTime(right) ?? 0),
    );
  return next
    ? next.formerTeam
    : team && { members: team.members.map(({ address }) => address) };
}

export function votersOf(
  account: Pick<SharedAccountView, "team" | "requests">,
  request: SharedAccountRequest,
): Voter[] {
  const current = (account.team?.members ?? []).map(({ address }) => address);
  const { status, approvedBy, declinedBy } = request;
  const formerTeam = request.formerTeam ?? teamAtClosing(account, request);
  const isOpen = status === "open" && current.length > 0;
  const team = isOpen ? current : (formerTeam?.members ?? current);
  if (isOpen || formerTeam) {
    return team.map((address, index) => ({ address, index }));
  }
  const voted = new Set([...approvedBy, ...declinedBy]);
  const members = team
    .map((address, index) => ({ address, index }))
    .filter(({ address }) => voted.has(address));
  const others = [...voted]
    .filter((address) => !team.includes(address))
    .map((address) => ({ address, index: undefined }));
  return [...members, ...others];
}
