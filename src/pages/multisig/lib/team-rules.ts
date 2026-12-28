import { isValidStellarPublicAddress } from "@/shared/lib/stellar/is-valid-stellar-public-address";

export const MAX_MEMBERS = 10;
export const MIN_MEMBERS = 2;
export const MAX_NAME_LENGTH = 40;

const PLAIN_TEXT = /^[^\p{Cc}\p{Cf}\p{Cs}\u2028\u2029]+$/u;

export type TeamMemberDraft = { address: string; name: string };
export type AddressIssue = "invalidAddress" | "duplicate";

export function isValidName(name: string): boolean {
  const trimmed = name.trim();
  return trimmed.length <= MAX_NAME_LENGTH && PLAIN_TEXT.test(trimmed);
}

export function isAccountAddress(value: string): boolean {
  return value.startsWith("G") && isValidStellarPublicAddress(value);
}

export function addressIssue(
  value: string,
  occupied: readonly string[],
): AddressIssue | undefined {
  if (!isAccountAddress(value)) {
    return "invalidAddress";
  }
  return occupied.includes(value) ? "duplicate" : undefined;
}

export function firstInvalidMember(
  members: readonly TeamMemberDraft[],
): number {
  const addresses = members.map(({ address }) => address);
  return addresses.findIndex((address, index) =>
    addressIssue(address, addresses.slice(0, index)),
  );
}

export function namesOf(
  members: readonly TeamMemberDraft[],
): Record<string, string> {
  return Object.fromEntries(
    members.flatMap(({ address, name }) =>
      name.trim() ? [[address, name.trim()]] : [],
    ),
  );
}

export type TeamDraft = { members: readonly string[]; threshold: number };

export function teamDifference(before: TeamDraft, next: TeamDraft) {
  return {
    leaving: before.members.filter((item) => !next.members.includes(item)),
    joining: next.members.filter((item) => !before.members.includes(item)),
    isSameThreshold: before.threshold === next.threshold,
    isSameSize: before.members.length === next.members.length,
  };
}

export type TeamIssue =
  | "noChange"
  | "lowerFirst"
  | "tooManyMembers"
  | "tooFewMembers";

export function teamIssue(
  before: TeamDraft,
  next: TeamDraft,
): TeamIssue | undefined {
  if (next.members.length > MAX_MEMBERS) {
    return "tooManyMembers";
  }
  if (next.members.length < MIN_MEMBERS) {
    return "tooFewMembers";
  }
  if (next.threshold > next.members.length) {
    return "lowerFirst";
  }
  const { leaving, joining, isSameThreshold } = teamDifference(before, next);
  const isSameTeam = leaving.length === 0 && joining.length === 0;
  return isSameTeam && isSameThreshold ? "noChange" : undefined;
}
