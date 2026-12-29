import type {
  SharedAccountRequest,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";

export type Voter = { address: string; index: number | undefined };

export function votersOf(
  account: Pick<SharedAccountView, "team">,
  request: SharedAccountRequest,
): Voter[] {
  const current = (account.team?.members ?? []).map(({ address }) => address);
  const { status, formerTeam, approvedBy, declinedBy } = request;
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
