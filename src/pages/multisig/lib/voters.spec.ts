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
