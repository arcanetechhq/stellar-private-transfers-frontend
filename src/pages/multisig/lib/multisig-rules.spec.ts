import { describe, expect, it, jest } from "@jest/globals";
import type {
  SharedAccountRequest,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";
import {
  accountHistory,
  invitedTeam,
  isJoining,
  requestStage,
} from "./activity";
import { hasApprovedRequests } from "./approved-requests";
import { accountWithSameName, nameMarkers } from "./similar-names";
import { changeIssue, firstChange, nextTeam } from "./team-change";
import { addressIssue, isValidName, namesOf, teamIssue } from "./team-rules";

jest.mock("@/shared/lib/stellar/is-valid-stellar-public-address", () => ({
  isValidStellarPublicAddress: (value: string) => /^[GM]_[A-Z]+$/u.test(value),
}));

const NEWCOMER = "G_NEWCOMER";
const first = "G_FIRST";
const second = "G_SECOND";
const third = "G_THIRD";
const members = [first, second, third];

const TOO_LONG = 41;
const NOW = 1000;
const EXECUTED_AT = 300;
const DEPOSITED_AT = 200;

function request(patch: Partial<SharedAccountRequest>): SharedAccountRequest {
  return {
    id: "1",
    kind: "payment",
    status: "open",
    author: first,
    expiresAt: 5000,
    summary: {
      asset: "XLM",
      amount: 15_000_000n,
      recipient: NEWCOMER,
      waitsForClaim: false,
      fee: 10n,
    },
    approvedBy: [],
    approvalsNeeded: 2,
    confirmedBy: [],
    declinedBy: [],
    canConfirm: false,
    canApprove: false,
    canSend: false,
    ...patch,
  };
}

function account(patch: Partial<SharedAccountView> = {}): SharedAccountView {
  return {
    id: "a",
    address: NEWCOMER,
    name: "Team",
    teamName: "Team",
    names: {},
    status: "added",
    isMember: true,
    isUpToDate: true,
    needsNewCopy: false,
    isClosed: false,
    team: {
      members: members.map((address) => ({
        address,
        isMe: address === first,
        hasOpened: true,
      })),
      threshold: 2,
    },
    balances: [],
    unreadablePayments: 0,
    requests: [],
    deposits: [],
    ...patch,
  };
}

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

describe("activity", () => {
  it("shows confirmations before approvals", () => {
    const newTeam = { members, threshold: 2 };
    expect(requestStage(request({ newTeam, confirmedBy: [first] }))).toBe(
      "confirming",
    );
    expect(requestStage(request({ newTeam, confirmedBy: members }))).toBe(
      "open",
    );
    expect(requestStage(request({ approvedBy: [first, second] }))).toBe(
      "ready",
    );
    expect(requestStage(request({ status: "expired" }))).toBe("expired");
    expect(requestStage(request({ status: "closed" }))).toBe("closed");
  });

  it("sorts closed requests and deposits by time", () => {
    const items = accountHistory(
      account({
        requests: [
          request({
            id: "1",
            status: "done",
            receipt: { time: EXECUTED_AT, txHash: "x" },
          }),
          request({ id: "2" }),
          request({ id: "3", status: "cancelled", expiresAt: 9000 }),
        ],
        deposits: [
          {
            asset: "XLM",
            amount: 1n,
            receipt: { time: DEPOSITED_AT, txHash: "y" },
          },
          { asset: "XLM", amount: 1n },
        ],
      }),
      NOW,
    );
    expect(items.map(({ time }) => time)).toEqual([
      NOW,
      EXECUTED_AT,
      DEPOSITED_AT,
      0,
    ]);
  });

  it("shows a newcomer the team they are asked to join", () => {
    const newTeam = { members: [...members, NEWCOMER], threshold: 2 };
    const outside = account({
      isMember: false,
      team: undefined,
      requests: [request({ newTeam })],
    });
    expect(invitedTeam(outside, NEWCOMER)).toEqual(newTeam);
    expect(invitedTeam(outside, "G_OTHER")).toBeUndefined();
  });

  it("tells a future member from a former one", () => {
    const newTeam = { members: [...members, NEWCOMER], threshold: 2 };
    const outside = account({ isMember: false });
    expect(isJoining(outside, NEWCOMER)).toBe(false);
    expect(
      isJoining({ ...outside, requests: [request({ newTeam })] }, NEWCOMER),
    ).toBe(true);
    expect(
      isJoining(
        { ...outside, requests: [request({ newTeam, status: "done" })] },
        NEWCOMER,
      ),
    ).toBe(false);
  });
});
