import { describe, expect, it, jest } from "@jest/globals";
import {
  accountHistory,
  invitedTeam,
  isFormer,
  isJoining,
  openRequests,
  requestStage,
} from "./activity";
import {
  account,
  first,
  members,
  NEWCOMER,
  request,
  second,
} from "./spec-fixtures";
import { changeOf } from "./team-change";

jest.mock("@/shared/lib/stellar/is-valid-stellar-public-address", () => ({
  isValidStellarPublicAddress: (value: string) => /^[GM]_[A-Z]+$/u.test(value),
}));

const newTeam = { members: [...members, NEWCOMER], threshold: 2 };
const NOW = 1000;
const EXECUTED_AT = 300;
const DEPOSITED_AT = 200;

describe("activity", () => {
  it("puts the newest open request first", () => {
    const requests = [
      request({ id: "new", createdAt: EXECUTED_AT }),
      request({ id: "old", createdAt: DEPOSITED_AT }),
      request({ id: "closed", status: "done", createdAt: NOW }),
      request({ id: "undated" }),
    ];
    const queue = openRequests(account({ requests }));
    expect(queue.map(({ id }) => id)).toEqual(["new", "old", "undated"]);
  });

  it("names a team change by what it does", () => {
    const formerTeam = { members, threshold: 2 };
    const changeTo = (next: string[], threshold = 2) =>
      changeOf(request({ formerTeam, newTeam: { members: next, threshold } }));
    expect(changeTo([...members, NEWCOMER])).toBe("add");
    expect(changeTo([first])).toBe("remove");
    expect(changeTo([first, NEWCOMER])).toBe("replace");
    expect(changeTo([...members], 1)).toBe("threshold");
    expect(changeOf(request({}))).toBeUndefined();
  });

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
    expect(requestStage(request({ sendingBy: first }))).toBe("sending");
    expect(requestStage(request({ status: "expired" }))).toBe("expired");
    expect(requestStage(request({ status: "closed" }))).toBe("closed");
  });

  it("shows a newcomer the team they are asked to join", () => {
    const outside = account({
      isMember: false,
      team: undefined,
      requests: [request({ newTeam })],
    });
    expect(invitedTeam(outside, NEWCOMER)).toEqual(newTeam);
    expect(invitedTeam(outside, "G_OTHER")).toBeUndefined();
  });

  it("tells a future member from a former one", () => {
    const outside = account({ isMember: false });
    expect(isJoining(outside, NEWCOMER)).toBe(false);
    expect(
      isJoining({ ...outside, requests: [request({ newTeam })] }, NEWCOMER),
    ).toBe(true);
    const requests = [request({ newTeam, status: "done" })];
    expect(isJoining({ ...outside, requests }, NEWCOMER)).toBe(false);
  });
});

describe("history", () => {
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
          request({ id: "3", status: "cancelled", closedAt: 9000 }),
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

  it("dates a closed request by its closing, never by its deadline", () => {
    const deadline = 2 * NOW;
    const items = accountHistory(
      account({
        requests: [
          request({
            id: "1",
            status: "done",
            receipt: { time: EXECUTED_AT, txHash: "x" },
          }),
          request({ id: "2", status: "outdated", expiresAt: deadline }),
          request({
            id: "3",
            status: "cancelled",
            closedAt: NOW - 1,
            expiresAt: deadline,
          }),
        ],
      }),
      NOW,
    );
    expect(items.map(({ time }) => time)).toEqual([
      NOW - 1,
      EXECUTED_AT,
      EXECUTED_AT,
    ]);
  });

  it("keeps the open requests of a former member in the history", () => {
    const outside = account({ isMember: false, requests: [request({})] });
    expect(isFormer(outside, NEWCOMER)).toBe(true);
    expect(accountHistory(outside, NOW)).toHaveLength(1);
  });
});
