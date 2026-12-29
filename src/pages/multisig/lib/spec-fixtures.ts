import type {
  SharedAccountRequest,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";

export const NEWCOMER = "G_NEWCOMER";
export const first = "G_FIRST";
export const second = "G_SECOND";
export const third = "G_THIRD";
export const members = [first, second, third];

export function request(
  patch: Partial<SharedAccountRequest>,
): SharedAccountRequest {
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
    isStopLate: false,
    canConfirm: false,
    canApprove: false,
    canSend: false,
    canCancel: false,
    willApprove: false,
    isUnsent: false,
    ...patch,
  };
}

export function account(
  patch: Partial<SharedAccountView> = {},
): SharedAccountView {
  return {
    id: "a",
    address: NEWCOMER,
    name: "Team",
    teamName: "Team",
    names: {},
    status: "added",
    isMember: true,
    isUpToDate: true,
    oldCopy: undefined,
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
    unsentInvitations: 0,
    canExportInvitation: false,
    requests: [],
    deposits: [],
    ...patch,
  };
}
