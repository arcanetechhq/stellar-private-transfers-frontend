import type {
  SharedAccountsService,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";
import {
  connectSharedAccounts,
  type SharedAccountsMember,
} from "../lib/connect-shared-accounts";
import { sharedAccountErrorKey } from "../lib/shared-account-error-key";
import { readSeenOutcomes, rememberSeenOutcomes } from "../lib/seen-outcomes";
import {
  readyAfterMyApproval,
  type AccountRequest,
} from "../lib/waiting-requests";

export type SharedAccountsState = {
  wallet: string | undefined;
  status: "locked" | "loading" | "ready" | "failed";
  accounts: readonly SharedAccountView[];
  syncedAt: number | undefined;
  isFirstLook: boolean;
  behind: readonly string[];
  isExchangeReachable: boolean;
  errorKey: string | undefined;
  seenOutcomes: readonly string[];
  sending: readonly string[];
};

const LOCKED: SharedAccountsState = {
  wallet: undefined,
  status: "locked",
  accounts: [],
  syncedAt: undefined,
  isFirstLook: true,
  behind: [],
  isExchangeReachable: true,
  errorKey: undefined,
  seenOutcomes: [],
  sending: [],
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

async function sendReady({ account, request }: AccountRequest): Promise<void> {
  if (state.sending.includes(request.id)) {
    return;
  }
  const current = connection;
  update({ sending: [...state.sending, request.id] });
  await runOnSharedAccounts((service) =>
    service.send(account.id, request.id),
  ).catch(() => {});
  if (connection === current) {
    update({ sending: state.sending.filter((id) => id !== request.id) });
  }
}

async function loadFrom(
  current: Promise<SharedAccountsService>,
): Promise<void> {
  try {
    const service = await current;
    const before = state.accounts;
    const accounts = await service.sync();
    if (connection === current) {
      update({
        accounts,
        status: "ready",
        syncedAt: Date.now(),
        isFirstLook: false,
        behind: accounts
          .filter(({ isUpToDate }) => !isUpToDate)
          .map(({ id }) => id),
        isExchangeReachable: service.isExchangeReachable,
        errorKey: undefined,
      });
      for (const ready of readyAfterMyApproval(before, accounts)) {
        void sendReady(ready);
      }
    }
  } catch (error) {
    if (connection === current) {
      update({
        status: state.status === "ready" ? "ready" : "failed",
        isFirstLook: false,
        errorKey: sharedAccountErrorKey(error),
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
  const current = connectSharedAccounts(member);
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
