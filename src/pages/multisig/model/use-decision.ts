import { useState } from "react";
import type {
  SharedAccountRequest,
  SharedAccountsService,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";
import {
  isFundedNow,
  sendSharedRequest,
  useSharedAccounts,
} from "@/features/shared-accounts";
import { unconfirmedKey } from "../lib/unconfirmed";
import { useAction } from "./use-action";

export type DecisionKind =
  "approve" | "confirm" | "decline" | "cancel" | "send";

function canStart(
  account: SharedAccountView,
  request: SharedAccountRequest,
): boolean {
  return (
    request.canSend &&
    request.sendingBy === undefined &&
    isFundedNow(account, request)
  );
}

async function isReadyToSend(
  service: SharedAccountsService,
  target: { accountId: string; requestId: string },
): Promise<boolean> {
  const accounts = await service.list();
  const account = accounts.find(({ id }) => id === target.accountId);
  const request = account?.requests.find(({ id }) => id === target.requestId);
  return (
    account !== undefined && request !== undefined && canStart(account, request)
  );
}

type Failure = { kind: DecisionKind; at: number };

function isRechecked(
  failure: Failure | undefined,
  now: { request: SharedAccountRequest; checkedFrom: number | undefined },
): boolean {
  const { request, checkedFrom } = now;
  if (failure === undefined || checkedFrom === undefined) {
    return false;
  }
  const isStillSending =
    failure.kind === "send" && request.sendingBy !== undefined;
  return !isStillSending && checkedFrom > failure.at;
}

export function useDecision(
  account: SharedAccountView,
  request: SharedAccountRequest,
) {
  const [active, setActive] = useState<DecisionKind>();
  const [failure, setFailure] = useState<Failure>();
  const { checkedFrom } = useSharedAccounts();
  const action = useAction();
  const target = { accountId: account.id, requestId: request.id };

  const act = async (
    kind: DecisionKind,
    work: (service: SharedAccountsService) => Promise<unknown>,
  ) => {
    setActive(kind);
    setFailure(undefined);
    const isDone = await action.run(async (service) => {
      await work(service);
      return true;
    });
    setActive(undefined);
    if (!isDone) {
      setFailure({ kind, at: Date.now() });
    }
    return isDone === true;
  };
  const send = () =>
    act("send", () => sendSharedRequest(account.id, request.id));
  const approve = async (warningsRead: boolean) => {
    let isReady = false;
    const isApproved = await act("approve", async (service) => {
      await service.approve(account.id, request.id, { warningsRead });
      isReady = await isReadyToSend(service, target);
    });
    if (isApproved && isReady) {
      await send();
    }
  };
  const needsAttention = action.warnings.length > 0;
  const isChecked = isRechecked(failure, { request, checkedFrom });
  return {
    active,
    busy: action.busy,
    failed: failure?.kind,
    isLocked: failure !== undefined && !isChecked && !needsAttention,
    errorKey: unconfirmedKey(action.errorKey, {
      step: failure?.kind === "send" ? "submission" : "decision",
      isChecked,
    }),
    needsAttention,
    approve,
    send,
    confirm: () =>
      act("confirm", (service) => service.confirm(account.id, request.id)),
    decline: () =>
      act("decline", (service) => service.decline(account.id, request.id)),
    cancel: () =>
      act("cancel", (service) => service.cancel(account.id, request.id)),
  };
}

export type Decision = ReturnType<typeof useDecision>;
