import React from "react";
import { Combine } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { PaymentReview } from "../model/use-payment";
import { Notice, Spinner } from "./primitives";

const ICON_SIZE = 16;

export function PaymentWarnings({
  review,
}: {
  review: PaymentReview | undefined;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { issue, notice } = review ?? {};
  return (
    <>
      {notice ? (
        <Notice tone={notice === "recipientWaits" ? "warning" : "danger"}>
          <p>{translate(notice)}</p>
        </Notice>
      ) : undefined}
      {issue && issue !== "mergeFirst" ? (
        <Notice tone={issue === "notEnough" ? "danger" : "warning"}>
          <p>{translate(issue)}</p>
        </Notice>
      ) : undefined}
    </>
  );
}

export function SplitMoney(properties: {
  busy: boolean;
  disabled?: boolean;
  merge: () => Promise<void>;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { busy, disabled, merge } = properties;
  return (
    <Notice>
      <p>{translate("mergeFirst")}</p>
      <button
        type="button"
        className="tre-secondary"
        disabled={busy || disabled}
        onClick={merge}
      >
        {busy ? <Spinner /> : <Combine size={ICON_SIZE} aria-hidden="true" />}
        {translate("proposeMerge")}
      </button>
    </Notice>
  );
}
