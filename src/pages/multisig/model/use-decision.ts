import { useState } from "react";
import type {
  SharedAccountRequest,
  SharedAccountsService,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";
import { isFundedNow, sendSharedRequest } from "@/features/shared-accounts";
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

export function useDecision(
  account: SharedAccountView,
  request: SharedAccountRequest,
) {
  const [active, setActive] = useState<DecisionKind>();
  const action = useAction();
  const target = { accountId: account.id, requestId: request.id };

  const act = async (
    kind: DecisionKind,
    work: (service: SharedAccountsService) => Promise<unknown>,
  ) => {
    setActive(kind);
    const isDone = await action.run(async (service) => {
      await work(service);
      return true;
    });
    setActive(undefined);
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
  return {
    active,
    busy: action.busy,
    errorKey: action.errorKey,
    needsAttention: action.warnings.length > 0,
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
