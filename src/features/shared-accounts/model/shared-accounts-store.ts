import type {
  SharedAccountSendStage,
  SharedAccountsService,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";
import { reportFailure } from "@/shared/lib/failure";
import {
  connectSharedAccounts,
  type SharedAccountsMember,
} from "../lib/connect-shared-accounts";
import { sharedAccountErrorKey } from "../lib/shared-account-error-key";
import { readSeenOutcomes, rememberSeenOutcomes } from "../lib/seen-outcomes";
import { readyAfterMyApproval } from "../lib/waiting-requests";

export type Sending = { stage: SharedAccountSendStage; startedAt: number };

export type SharedAccountsState = {
  wallet: string | undefined;
  status: "locked" | "loading" | "ready" | "failed";
  accounts: readonly SharedAccountView[];
  syncedAt: number | undefined;
  checkedFrom: number | undefined;
  isFirstLook: boolean;
  behind: readonly string[];
  isExchangeReachable: boolean;
  errorKey: string | undefined;
  seenOutcomes: readonly string[];
  hasSigned: boolean;
  sending: Readonly<Partial<Record<string, Sending>>>;
};

const LOCKED: SharedAccountsState = {
  wallet: undefined,
  status: "locked",
  accounts: [],
  syncedAt: undefined,
  checkedFrom: undefined,
  isFirstLook: true,
  behind: [],
  isExchangeReachable: true,
  errorKey: undefined,
  seenOutcomes: [],
  hasSigned: false,
  sending: {},
};

let state = LOCKED;
let connection: Promise<SharedAccountsService> | undefined;
let connectedMember: SharedAccountsMember | undefined;
const listeners = new Set<() => void>();

function update(patch: Partial<SharedAccountsState>): void {
  state = { ...state, ...patch };
  for (const listener of listeners) {
    listener();
  }
}

export function getSharedAccountsState(): SharedAccountsState {
  return state;
}

export function subscribeSharedAccounts(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function lockSharedAccounts(): void {
  if (state === LOCKED) {
    return;
  }
  connection = undefined;
  connectedMember = undefined;
  state = LOCKED;
  update({});
}

async function showStored(
  current: Promise<SharedAccountsService>,
): Promise<void> {
  const service = await current;
  const accounts = await service.list();
  if (connection === current && accounts.length > 0) {
    update({ accounts, status: "ready" });
  }
}

export async function sendSharedRequest(
  accountId: string,
  requestId: string,
): Promise<void> {
  if (state.sending[requestId]) {
    return;
  }
  const current = connection;
  const startedAt = Date.now();
  const onStage = (stage: SharedAccountSendStage) => {
    if (connection === current) {
      update({
        sending: { ...state.sending, [requestId]: { stage, startedAt } },
      });
    }
  };
  onStage("checking");
  try {
    await runOnSharedAccounts((service) =>
      service.send(accountId, requestId, { onStage }),
    );
  } finally {
    if (connection === current) {
      const others = Object.entries(state.sending).filter(
        ([id]) => id !== requestId,
      );
      update({ sending: Object.fromEntries(others) });
    }
  }
}

async function loadFrom(
  current: Promise<SharedAccountsService>,
): Promise<void> {
  try {
    const service = await current;
    const before = state.accounts;
    const checkedFrom = Date.now();
    const accounts = await service.sync();
    if (connection === current) {
      update({
        accounts,
        status: "ready",
        syncedAt: Date.now(),
        checkedFrom,
        isFirstLook: false,
        behind: accounts
          .filter(({ isUpToDate }) => !isUpToDate)
          .map(({ id }) => id),
        isExchangeReachable: service.isExchangeReachable,
        errorKey: undefined,
      });
      for (const ready of readyAfterMyApproval(before, accounts)) {
        void sendSharedRequest(ready.account.id, ready.request.id).catch(
          () => {},
        );
      }
    }
  } catch (error) {
    reportFailure("multisig-sync", error);
    if (connection === current) {
      update({
        status: state.status === "ready" ? "ready" : "failed",
        isFirstLook: false,
        errorKey: sharedAccountErrorKey(error, "errors.readFailed"),
      });
    }
  }
}

export async function openSharedAccounts(
  member: SharedAccountsMember,
): Promise<void> {
  if (state.wallet === member.wallet && state.status !== "failed") {
    return;
  }
  const current = connectSharedAccounts(member, {
    onSigned: () => {
      if (connection === current) {
        update({ hasSigned: true });
      }
    },
  });
  connection = current;
  connectedMember = member;
  update({
    ...LOCKED,
    wallet: member.wallet,
    status: "loading",
    seenOutcomes: readSeenOutcomes(member.wallet),
  });
  await showStored(current).catch(() => {});
  await loadFrom(current);
}

export async function refreshSharedAccounts(): Promise<void> {
  if (state.status === "failed" && connectedMember) {
    await openSharedAccounts(connectedMember);
    return;
  }
  if (connection) {
    await loadFrom(connection);
  }
}

export async function showStoredAccounts(): Promise<void> {
  if (connection) {
    await showStored(connection);
  }
}

export async function runOnSharedAccounts<Result>(
  work: (service: SharedAccountsService) => Promise<Result>,
): Promise<Result> {
  const current = connection;
  if (!current) {
    throw new Error("Shared accounts are locked.");
  }
  const service = await current;
  try {
    return await work(service);
  } finally {
    if (connection === current) {
      update({ hasSigned: false });
    }
    const accounts = await service.list().catch(() => {});
    if (accounts && connection === current) {
      update({ accounts, isExchangeReachable: service.isExchangeReachable });
    }
  }
}

export function markOutcomesSeen(requestIds: readonly string[]): void {
  const { wallet, seenOutcomes } = state;
  if (!wallet || requestIds.every((id) => seenOutcomes.includes(id))) {
    return;
  }
  update({ seenOutcomes: rememberSeenOutcomes(wallet, requestIds) });
}
