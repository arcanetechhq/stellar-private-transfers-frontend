import React from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import {
  requestMoneyIssue,
  sharedAccountPaths,
} from "@/features/shared-accounts";
import { deadlineAfter, DEFAULT_TERM_DAYS } from "../lib/request-term";
import { useAction } from "../model/use-action";
import { PublicWarning, SplitMoney } from "./payment-warnings";
import { Issue, Notice } from "./primitives";
import type { RequestProperties } from "./request-properties";

export function RequestWarnings({
  account,
  request,
}: RequestProperties): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const navigate = useNavigate();
  const { busy, errorKey, run } = useAction();
  const issue = requestMoneyIssue(account, request);
  const { asset, waitsForClaim } = request.summary;
  const merge = async () => {
    const requestId = await run((service) =>
      service.merge(account.id, {
        asset: asset ?? "",
        expiresAt: deadlineAfter(DEFAULT_TERM_DAYS),
      }),
    );
    if (requestId) {
      void navigate(sharedAccountPaths.request(account.id, requestId));
    }
  };
  return (
    <>
      {request.kind === "withdrawal" ? <PublicWarning /> : undefined}
      {request.kind === "merge" ? (
        <p className="tre-muted">{translate("mergeHint")}</p>
      ) : undefined}
      {waitsForClaim ? (
        <Notice>
          <p>{translate("recipientWaits")}</p>
        </Notice>
      ) : undefined}
      {issue === "mergeFirst" ? (
        <SplitMoney busy={busy} merge={merge} />
      ) : undefined}
      {issue && issue !== "mergeFirst" ? (
        <Notice tone={issue === "notEnough" ? "danger" : "warning"}>
          <p>{translate(issue === "notEnough" ? "requestNotEnough" : issue)}</p>
        </Notice>
      ) : undefined}
      <Issue issue={errorKey} />
    </>
  );
}
