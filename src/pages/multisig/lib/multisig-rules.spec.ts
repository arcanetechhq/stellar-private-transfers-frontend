import { describe, expect, it, jest } from "@jest/globals";
import type { SharedAccountRequest } from "@arcanetech/privacy-sdk-stellar";
import { hasApprovedRequests } from "./approved-requests";
import { accountWithSameName, nameMarkers } from "./similar-names";
import {
  account,
  first,
  members,
  NEWCOMER,
  request,
  second,
  third,
} from "./spec-fixtures";
import {
  changeIssue,
  firstChange,
  needsEveryone,
  nextTeam,
} from "./team-change";
import { addressIssue, isValidName, namesOf, teamIssue } from "./team-rules";

jest.mock("@/shared/lib/stellar/is-valid-stellar-public-address", () => ({
  isValidStellarPublicAddress: (value: string) => /^[GM]_[A-Z]+$/u.test(value),
}));

const TOO_LONG = 41;

const isWarned = (patch: Partial<SharedAccountRequest>) =>
  hasApprovedRequests(account({ requests: [request(patch)] }));

describe("team rules", () => {
  it("accepts only new G addresses", () => {
    expect(addressIssue(NEWCOMER, members)).toBeUndefined();
    expect(addressIssue(first, members)).toBe("duplicate");
    expect(addressIssue("M_FIRST", members)).toBe("invalidAddress");
    expect(addressIssue("", members)).toBe("invalidAddress");
  });

  it("rejects names with hidden symbols", () => {
    expect(isValidName("Team treasury")).toBe(true);
    expect(isValidName("  ")).toBe(false);
    expect(isValidName("a".repeat(TOO_LONG))).toBe(false);
    expect(isValidName("Team\u202Eyrusaert")).toBe(false);
    expect(isValidName("Te\u200Bam")).toBe(false);
  });

  it("sends only filled names", () => {
    expect(
      namesOf([
        { address: first, name: " Ann " },
        { address: second, name: " " },
      ]),
    ).toEqual({ [first]: "Ann" });
  });

  it("requires a real change that keeps enough members", () => {
    const team = { members, threshold: 3 };
    expect(teamIssue(team, team)).toBe("noChange");
    expect(teamIssue(team, { members: [first, second], threshold: 3 })).toBe(
      "lowerFirst",
    );
    expect(teamIssue(team, { members: [first], threshold: 1 })).toBe(
      "tooFewMembers",
    );
    expect(teamIssue(team, { members, threshold: 2 })).toBeUndefined();
  });
});

describe("team change", () => {
  it("warns about approvals that nobody can take back", () => {
    const approvedBy = [first];
    expect(isWarned({ status: "open", approvedBy })).toBe(true);
    expect(isWarned({ status: "open", approvedBy: [] })).toBe(false);
    expect(isWarned({ status: "done", approvedBy })).toBe(false);
  });

  const change = firstChange(account());
  const before = { members, threshold: 2 };

  it("starts with somebody else, because the author has to stay", () => {
    const mine = account().team!.members.find(({ isMe }) => isMe);
    expect(change.selected).not.toBe(mine?.address);
    expect(members).toContain(change.selected);
  });

  it("changes only what was asked", () => {
    const incoming = { address: NEWCOMER, name: "" };
    expect(nextTeam(before, { ...change, incoming })).toEqual({
      members: [...members, NEWCOMER],
      threshold: 2,
    });
    expect(
      nextTeam(before, { ...change, kind: "remove", selected: second }),
    ).toEqual({ members: [first, third], threshold: 2 });
    expect(
      nextTeam(before, {
        ...change,
        kind: "replace",
        selected: second,
        incoming,
      }).members,
    ).toEqual([first, NEWCOMER, third]);
    expect(
      nextTeam(before, { ...change, kind: "threshold", threshold: 3 }),
    ).toEqual({ members, threshold: 3 });
  });

  it("warns when every member of the next team must approve", () => {
    const incoming = { address: NEWCOMER, name: "" };
    const all = { members, threshold: 3 };
    const removal = { ...change, kind: "remove" as const, selected: second };
    expect(needsEveryone(before, removal)).toBe(true);
    expect(needsEveryone(all, { ...change, incoming })).toBe(false);
    expect(
      needsEveryone(all, { ...change, kind: "replace", selected: second }),
    ).toBe(true);
  });

  it("finds mistakes before a request is made", () => {
    expect(changeIssue(account(), change)).toBe("invalidAddress");
    expect(changeIssue(account(), { ...change, kind: "threshold" })).toBe(
      "noChange",
    );
    expect(changeIssue(account(), { ...change, kind: "rename" })).toBe(
      "noChange",
    );
    expect(
      changeIssue(account(), { ...change, kind: "rename", name: "New" }),
    ).toBeUndefined();
  });
});

describe("look-alike accounts", () => {
  it("compares names without case, spaces and letter variants", () => {
    const other = account({ id: "b", name: " TEAM ", status: "new" });
    expect(accountWithSameName(other, [account(), other])?.id).toBe("a");
    expect(
      accountWithSameName({ ...other, name: "Ops", teamName: "Ops" }, [
        account(),
      ]),
    ).toBeUndefined();
    const renamed = account({ name: "Mine" });
    expect(accountWithSameName(other, [renamed])?.id).toBe("a");
  });

  it("marks only repeated names", () => {
    const markers = nameMarkers([
      account(),
      account({ id: "b" }),
      account({ id: "c", name: "Ops" }),
    ]);
    expect([...markers.keys()]).toEqual(["a", "b"]);
    expect(new Set(markers.values()).size).toBe(2);
  });
});
