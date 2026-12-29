import React from "react";
import {
  ArrowUpFromLine,
  ArrowUpRight,
  ChevronRight,
  Users,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { sharedAccountPaths } from "@/features/shared-accounts";
import { hasMoney } from "../lib/closed-account";
import { hasOpenChange } from "../lib/team-change";
import { AccountScreen } from "./account-screen";

const ICON_SIZE = 24;
const MEMBERS_ICON_SIZE = 23;
const CHEVRON_SIZE = 17;

function Choice(properties: {
  to: string;
  icon: React.ReactNode;
  title: string;
  hint: string;
  isWide?: boolean;
  disabled?: boolean;
}): React.JSX.Element {
  const { to, icon, title, hint, isWide, disabled } = properties;
  const className = `groups-choice tre-panel ui-card${
    isWide ? " groups-transfer-choice" : ""
  }`;
  const content = (
    <>
      {icon}
      <span>
        <strong>{title}</strong>
        <span>{hint}</span>
      </span>
      <ChevronRight size={CHEVRON_SIZE} />
    </>
  );
  return disabled ? (
    <button type="button" className={className} disabled>
      {content}
    </button>
  ) : (
    <Link className={className} to={to}>
      {content}
    </Link>
  );
}

function Choices({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const isFunded = hasMoney(account);
  const hintOf = (key: string) => translate(isFunded ? key : "noFunds");
  return (
    <section className="tre-stack">
      <h2>{translate("propose")}</h2>
      <div className="tre-pair">
        <Choice
          to={sharedAccountPaths.transfer(account.id)}
          icon={<ArrowUpRight size={ICON_SIZE} />}
          title={translate("kind.payment")}
          hint={hintOf("transferHint")}
          isWide
          disabled={!isFunded}
        />
        <Choice
          to={sharedAccountPaths.withdraw(account.id)}
          icon={<ArrowUpFromLine size={ICON_SIZE} />}
          title={translate("kind.withdrawal")}
          hint={hintOf("withdrawHint")}
          disabled={!isFunded}
        />
        <Choice
          to={sharedAccountPaths.change(account.id)}
          icon={<Users size={MEMBERS_ICON_SIZE} />}
          title={translate("manage")}
          hint={translate(
            hasOpenChange(account) ? "pendingChange" : "manageHint",
          )}
        />
      </div>
    </section>
  );
}

export function MultisigProposePage(): React.JSX.Element {
  return (
    <AccountScreen back={sharedAccountPaths.account} needsOpenAccount>
      {(account) => <Choices account={account} />}
    </AccountScreen>
  );
}
