import React from "react";
import { ChevronRight, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import {
  sharedAccountPaths,
  useSharedAccountNews,
} from "@/features/shared-accounts";

const ICON_SIZE = 18;

export function MultisigNotice(): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  const { waiting } = useSharedAccountNews();
  if (waiting.length === 0) {
    return undefined;
  }
  return (
    <Link
      to={sharedAccountPaths.home}
      className="ui-card flex items-center justify-between gap-3 px-4 py-3"
    >
      <span className="flex items-center gap-3">
        <ShieldCheck size={ICON_SIZE} aria-hidden="true" />
        {translate("notice.title", { total: waiting.length })}
      </span>
      <span className="flex items-center gap-1">
        {translate("notice.open")}
        <ChevronRight size={ICON_SIZE} aria-hidden="true" />
      </span>
    </Link>
  );
}
