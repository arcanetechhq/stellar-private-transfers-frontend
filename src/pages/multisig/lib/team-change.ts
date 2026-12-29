import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import {
  addressIssue,
  isValidName,
  MAX_MEMBERS,
  teamIssue,
  type TeamDraft,
  type TeamMemberDraft,
} from "./team-rules";

export const CHANGE_KINDS = [
  "add",
  "remove",
  "replace",
  "threshold",
  "rename",
] as const;

export type ChangeKind = typeof CHANGE_KINDS[number];

export type ChangeDraft = {
  kind: ChangeKind;
  selected: string;
  incoming: TeamMemberDraft;
  threshold: number;
  name: string;
};

export function currentTeam(account: SharedAccountView): TeamDraft {
  return {
    members: (account.team?.members ?? []).map(({ address }) => address),
    threshold: account.team?.threshold ?? 0,
  };
}

export function firstChange(account: SharedAccountView): ChangeDraft {
  const { members, threshold } = currentTeam(account);
  return {
    kind: members.length < MAX_MEMBERS ? "add" : "replace",
    selected: members.at(-1) ?? "",
    incoming: { address: "", name: "" },
    threshold,
    name: account.teamName,
  };
}

export function nextTeam(before: TeamDraft, change: ChangeDraft): TeamDraft {
  const { members, threshold } = before;
  const { incoming, selected } = change;
  switch (change.kind) {
    case "add": {
      return { members: [...members, incoming.address], threshold };
    }
    case "remove": {
      return {
        members: members.filter((address) => address !== selected),
        threshold,
      };
    }
    case "replace": {
      return {
        members: members.map((address) =>
          address === selected ? incoming.address : address,
        ),
        threshold,
      };
    }
    case "threshold": {
      return { members, threshold: change.threshold };
    }
    case "rename": {
      return before;
    }
  }
}

export function changeIssue(
  account: SharedAccountView,
  change: ChangeDraft,
): string | undefined {
  const before = currentTeam(account);
  if (change.kind === "rename") {
    if (!isValidName(change.name)) {
      return "invalidName";
    }
    return change.name.trim() === account.teamName ? "noChange" : undefined;
  }
  if (change.kind === "add" || change.kind === "replace") {
    const issue = addressIssue(change.incoming.address, before.members);
    if (issue) {
      return issue;
    }
  }
  return teamIssue(before, nextTeam(before, change));
}

export function needsEveryone(
  before: TeamDraft,
  change: ChangeDraft,
): boolean {
  const { members, threshold } = nextTeam(before, change);
  const hasOwnWarning = change.kind === "threshold" || change.kind === "rename";
  return !hasOwnWarning && threshold === members.length;
}

export function removesMember({ kind }: ChangeDraft): boolean {
  return kind === "remove" || kind === "replace";
}

const FIELD_ISSUES = new Set(["invalidAddress", "duplicate", "invalidName"]);

export function isFieldIssue(issue: string | undefined): boolean {
  return issue !== undefined && FIELD_ISSUES.has(issue);
}
