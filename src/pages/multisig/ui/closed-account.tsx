import React from "react";
import { LockKeyhole } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { sharedAccountPaths } from "@/features/shared-accounts";
import { closedHintKey } from "../lib/closed-account";
import { Welcome } from "./gate";
import { Notice } from "./primitives";

const ICON_SIZE = 17;

export function ClosedNotice({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  return account.isClosed ? (
    <Notice tone="danger">
      <strong>{translate("closedTitle")}</strong>
      <p>{translate("closedHint")}</p>
      <p>{translate(closedHintKey(account))}</p>
    </Notice>
  ) : undefined;
}

export function ExitLink({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  return (
    <Link className="tre-primary" to={sharedAccountPaths.settings(account.id)}>
      <LockKeyhole size={ICON_SIZE} aria-hidden="true" />
      {translate("closedOpenExit")}
    </Link>
  );
}

export function ClosedAccount({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  return (
    <Welcome
      title={translate("closedTitle")}
      hint={translate(closedHintKey(account))}
    >
      <ExitLink account={account} />
    </Welcome>
  );
}
