import React from "react";
import { Inbox } from "lucide-react";
import { useTranslation } from "react-i18next";

const EMPTY_ICON_SIZE = 25;

export type ActivityTab = "queue" | "history";

export function EmptyActivity({
  tab,
}: {
  tab: ActivityTab;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const isQueue = tab === "queue";
  return (
    <div className="tre-empty">
      <Inbox size={EMPTY_ICON_SIZE} strokeWidth={1.4} />
      <p>{translate(isQueue ? "emptyQueue" : "emptyHistory")}</p>
      <p className="tre-muted">
        {translate(isQueue ? "emptyQueueHint" : "emptyHistoryHint")}
      </p>
    </div>
  );
}
