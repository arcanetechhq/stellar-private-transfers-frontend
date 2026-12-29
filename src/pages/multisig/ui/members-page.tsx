import React from "react";
import { Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { sharedAccountPaths } from "@/features/shared-accounts";
import { hasOpenChange } from "../lib/team-change";
import { usePeople } from "../model/use-people";
import { AccountScreen } from "./account-screen";
import { AccountSettings } from "./account-settings";
import { ClosedNotice } from "./closed-account";
import { PassInvitation } from "./pass-on";
import { PolicyCard, RosterItem } from "./policy";
import { RegistryKey, useRegistryKeys } from "./registry-keys";

const ICON_SIZE = 17;

function Directory({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const people = usePeople(account);
  const members = account.team?.members ?? [];
  const opened = members.filter(({ hasOpened }) => hasOpened).length;
  const { keys, failed } = useRegistryKeys(
    members.map(({ address }) => address),
  );
  return (
    <section className="tre-panel tre-directory ui-card">
      <div className="tre-roster">
        <div className="tre-bar">
          <h3>{translate("members")}</h3>
          <span className="tre-muted">
            {translate("openedCount", { opened, total: members.length })}
          </span>
        </div>
        <ol>
          {members.map(({ address, hasOpened }, index) => (
            <RosterItem
              key={address}
              address={address}
              index={index}
              people={people}
              details={
                <RegistryKey keys={keys} address={address} failed={failed} />
              }
            >
              <span
                className="tre-membership"
                data-state={hasOpened ? "joined" : "pending"}
              >
                {translate(hasOpened ? "opened" : "notOpened")}
              </span>
            </RosterItem>
          ))}
        </ol>
        <PassInvitation account={account} />
      </div>
    </section>
  );
}

export function MultisigMembersPage(): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  return (
    <AccountScreen back={sharedAccountPaths.account}>
      {(account) => (
        <>
          <ClosedNotice account={account} />
          <div className="tre-pair tre-members tre-activation">
            <PolicyCard
              name={account.name}
              team={{
                members: (account.team?.members ?? []).map(
                  ({ address }) => address,
                ),
                threshold: account.team?.threshold ?? 0,
              }}
            >
              {hasOpenChange(account) ? (
                <p>{translate("pendingChange")}</p>
              ) : undefined}
              {account.isClosed ? undefined : (
                <Link
                  className="tre-primary"
                  to={sharedAccountPaths.change(account.id)}
                >
                  <Users size={ICON_SIZE} />
                  {translate("manage")}
                </Link>
              )}
            </PolicyCard>
            <Directory account={account} />
          </div>
          <AccountSettings account={account} />
        </>
      )}
    </AccountScreen>
  );
}
