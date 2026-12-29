import { describe, expect, it } from "@jest/globals";
import type {
  SharedAccountRequest,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";
import { assetMoney, isFundedNow, moneyIssue } from "./request-money";
import {
  finishedRequestsOf,
  needsMe,
  readyAfterMyApproval,
  requestsWaitingForMe,
  wasRemovedBy,
} from "./waiting-requests";

const ME = "me";
const OTHER = "other";
const STROOP = 1n;
const NOTHING = 0n;

function request(patch: Partial<SharedAccountRequest>): SharedAccountRequest {
  return {
    id: "1",
    kind: "payment",
    status: "open",
    author: OTHER,
    expiresAt: 0,
    summary: { asset: "XLM", amount: 100n, waitsForClaim: false, fee: 1n },
    approvedBy: [],
    approvalsNeeded: 2,
    confirmedBy: [],
    declinedBy: [],
    isStopLate: false,
    canCancel: false,
    canConfirm: false,
    canApprove: false,
    canSend: false,
    willApprove: false,
    isUnsent: false,
    ...patch,
  };
}

function account(patch: Partial<SharedAccountView>): SharedAccountView {
  return {
    id: "a",
    address: "G",
    name: "Team",
    teamName: "Team",
    names: {},
    status: "added",
    isMember: true,
    isUpToDate: true,
    oldCopy: undefined,
    isClosed: false,
    team: {
      members: [
        { address: ME, isMe: true, hasOpened: true },
        { address: OTHER, isMe: false, hasOpened: true },
      ],
      threshold: 2,
    },
    balances: [
      { asset: "XLM", amount: 1000n, parts: 3, spendableAtOnce: 700n },
    ],
    unreadablePayments: 0,
    unsentInvitations: 0,
    canExportInvitation: false,
    requests: [],
    deposits: [],
    ...patch,
  };
}

describe("requests waiting for me", () => {
  it("asks for nothing in a closed account", () => {
    expect(
      needsMe(account({ isClosed: true }), request({ status: "closed" })),
    ).toBe(false);
  });

  it("waits for an approval, a confirmation and an execution", () => {
    expect(needsMe(account({}), request({ canApprove: true }))).toBe(true);
    expect(needsMe(account({}), request({ canConfirm: true }))).toBe(true);
    expect(needsMe(account({}), request({ canSend: true }))).toBe(true);
  });

  it("does not wait after my answer or after the end", () => {
    expect(needsMe(account({}), request({}))).toBe(false);
    expect(
      needsMe(account({}), request({ canApprove: true, declinedBy: [ME] })),
    ).toBe(false);
    expect(
      needsMe(account({}), request({ canApprove: true, status: "done" })),
    ).toBe(false);
  });

  it("does not wait while another member sends the request", () => {
    expect(
      needsMe(account({}), request({ canSend: true, sendingBy: OTHER })),
    ).toBe(false);
  });

  it("does not wait for an approval that is added by itself", () => {
    expect(
      needsMe(account({}), request({ canApprove: true, willApprove: true })),
    ).toBe(false);
  });

  it("waits for money before the execution", () => {
    const summary = { asset: "XLM", amount: 5000n, waitsForClaim: false };
    const costly = request({ canSend: true, summary: { ...summary, fee: 1n } });
    expect(needsMe(account({}), costly)).toBe(false);
    expect(isFundedNow(account({}), costly)).toBe(false);
  });

  it("tells a former member about the change that removed them", () => {
    const formerTeam = { members: [ME, OTHER], threshold: 2 };
    const removal = request({
      kind: "team-change",
      status: "done",
      formerTeam,
      newTeam: { members: [OTHER, "third"], threshold: 2 },
    });
    const outside = account({ isMember: false, requests: [removal] });
    expect(wasRemovedBy(removal, ME)).toBe(true);
    expect(wasRemovedBy(removal, OTHER)).toBe(false);
    expect(finishedRequestsOf([outside], ME)).toHaveLength(1);
  });

  it("ignores accounts that were not added", () => {
    const requests = [request({ canApprove: true })];
    const accounts = [
      account({ requests }),
      account({ id: "b", status: "new", requests }),
      account({ id: "c", status: "hidden", requests }),
    ];
    expect(
      requestsWaitingForMe(accounts).map((item) => item.account.id),
    ).toEqual(["a"]);
  });

  it("tells the author about the end of their own request only", () => {
    const accounts = [
      account({
        requests: [
          request({ id: "1", author: ME, status: "done" }),
          request({ id: "2", author: ME, status: "cancelled" }),
          request({ id: "3", author: OTHER, status: "done" }),
          request({ id: "4", author: ME }),
          request({ id: "5", author: ME, status: "declined" }),
        ],
      }),
    ];
    expect(
      finishedRequestsOf(accounts, ME).map((item) => item.request.id),
    ).toEqual(["1", "5"]);
  });
});

describe("money of an account", () => {
  const withRequests = account({
    requests: [
      request({ id: "1" }),
      request({ id: "2", status: "done" }),
      request({
        id: "3",
        summary: { asset: "USDC", amount: 5n, waitsForClaim: false, fee: 0n },
      }),
    ],
  });

  it("counts open requests of the same token with their fee", () => {
    expect(assetMoney(withRequests, { asset: "XLM" })).toEqual({
      total: 1000n,
      inRequests: 101n,
      available: 899n,
      spendableAtOnce: 700n,
    });
    expect(
      assetMoney(withRequests, { asset: "XLM", except: "1" }).inRequests,
    ).toBe(NOTHING);
  });

  it("never shows less than nothing", () => {
    const money = assetMoney(withRequests, { asset: "USDC" });
    expect(money).toMatchObject({ total: 0n, inRequests: 5n, available: 0n });
  });

  it("names the first obstacle of a payment", () => {
    const money = {
      total: 1000n,
      inRequests: 600n,
      available: 400n,
      spendableAtOnce: 700n,
    };
    const { available, spendableAtOnce, total } = money;
    expect(moneyIssue(money, available)).toBeUndefined();
    expect(moneyIssue(money, available + STROOP)).toBe("notEnoughWithOthers");
    expect(moneyIssue(money, spendableAtOnce)).toBe("notEnoughWithOthers");
    expect(moneyIssue(money, spendableAtOnce + STROOP)).toBe("mergeFirst");
    expect(moneyIssue(money, total)).toBe("mergeFirst");
    expect(moneyIssue(money, total + STROOP)).toBe("notEnough");
  });
});

const seen = (patch: Partial<SharedAccountRequest>) => [
  account({ requests: [request({ kind: "team-change", ...patch })] }),
];

describe("what is sent without another click", () => {
  const promised = seen({ willApprove: true });
  const ready = seen({ canSend: true });

  it("is what became ready with my promised approval", () => {
    expect(readyAfterMyApproval(promised, ready)).toHaveLength(1);
  });

  it("is nothing else", () => {
    expect(readyAfterMyApproval(ready, ready)).toEqual([]);
    expect(readyAfterMyApproval(promised, seen({}))).toEqual([]);
    const taken = seen({ canSend: true, sendingBy: OTHER });
    expect(readyAfterMyApproval(promised, taken)).toEqual([]);
  });
});
