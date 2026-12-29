import { describe, expect, it } from "@jest/globals";
import { account, first, NEWCOMER, request, second } from "./spec-fixtures";
import { votersOf } from "./voters";

const view = account();
const [, before] = (view.team?.members ?? []).map(({ address }) => address);

describe("votersOf", () => {
  it("shows the whole team while a request is open", () => {
    expect(votersOf(view, request({}))).toHaveLength(
      view.team?.members.length ?? 0,
    );
  });

  it("keeps the number of a member after the request is closed", () => {
    const closed = request({ status: "done", approvedBy: [before ?? ""] });
    expect(votersOf(view, closed)).toEqual([{ address: before, index: 1 }]);
  });

  it("keeps a member who did not vote after the request is closed", () => {
    const closed = request({
      status: "done",
      approvedBy: [first],
      closedAt: 20,
    });
    const known = account({ requests: [closed] });
    expect(votersOf(known, closed)).toHaveLength(
      known.team?.members.length ?? 0,
    );
  });

  it("takes the team that was there when the request was closed", () => {
    const closed = request({
      status: "done",
      approvedBy: [first],
      closedAt: 20,
    });
    const change = request({
      kind: "team-change",
      status: "done",
      formerTeam: { members: [first, NEWCOMER], threshold: 1 },
      closedAt: 30,
    });
    const known = account({ requests: [closed, change] });
    expect(votersOf(known, closed)).toEqual([
      { address: first, index: 0 },
      { address: NEWCOMER, index: 1 },
    ]);
  });

  it("gives no number to a person who left the team", () => {
    const closed = request({
      status: "done",
      approvedBy: [NEWCOMER],
      declinedBy: [first],
    });
    expect(votersOf(view, closed)).toEqual([
      { address: first, index: 0 },
      { address: NEWCOMER, index: undefined },
    ]);
  });

  it("shows a closed change with the team it was made for", () => {
    const formerTeam = { members: [second, NEWCOMER], threshold: 1 };
    const closed = request({
      status: "done",
      formerTeam,
      approvedBy: [second],
    });
    expect(votersOf(view, closed)).toEqual([
      { address: second, index: 0 },
      { address: NEWCOMER, index: 1 },
    ]);
  });
});
