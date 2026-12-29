import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import {
  sharedAccountPaths,
  useSharedAccounts,
} from "@/features/shared-accounts";
import { invitedTeam } from "../lib/activity";
import { accountWithSameName } from "../lib/similar-names";
import { useAction } from "../model/use-action";
import { usePeople } from "../model/use-people";
import { ClosedNotice } from "./closed-account";
import { RosterItem } from "./policy";
import { CopyValue, Issue, Notice, Spinner } from "./primitives";

function SameNameWarning({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  const { accounts } = useSharedAccounts();
  const similar = accountWithSameName(account, accounts);
  return similar ? (
    <Notice tone="danger">
      <strong>{translate("sameNameTitle")}</strong>
      <p>{translate("sameNameHint", { name: similar.name })}</p>
    </Notice>
  ) : undefined;
}

function InvitedBy({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  const { nameOf } = usePeople(account);
  const { invitedBy } = account;
  if (!invitedBy) {
    return undefined;
  }
  const name = nameOf(invitedBy);
  return (
    <div>
      <span className="tre-muted">
        {translate("invitedBy")}
        {name ? (
          <>
            {" "}
            · <bdi>{name}</bdi>
          </>
        ) : undefined}
      </span>
      <CopyValue value={invitedBy} />
    </div>
  );
}

function Team({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  const people = usePeople(account);
  const team = invitedTeam(account, people.me);
  if (!team) {
    return undefined;
  }
  return (
    <div className="tre-roster">
      <h3>{translate("members")}</h3>
      <ol>
        {team.members.map((address, index) => (
          <RosterItem
            key={address}
            address={address}
            index={index}
            people={people}
          />
        ))}
      </ol>
    </div>
  );
}

function useAnswer(account: SharedAccountView) {
  const navigate = useNavigate();
  const { requestId } = useParams();
  const { busy, errorKey, run } = useAction();
  const [pending, setPending] = useState<"added" | "hidden">();
  const answer = async (status: "added" | "hidden") => {
    setPending(status);
    const isSaved = await run(async (service) => {
      await service.setStatus(account.id, status);
      return true;
    });
    setPending(undefined);
    if (isSaved && status === "hidden") {
      void navigate(sharedAccountPaths.home);
    } else if (isSaved && !requestId) {
      void navigate(sharedAccountPaths.account(account.id));
    }
  };
  return { busy, errorKey, pending, answer };
}

function Heading({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { me } = usePeople();
  const team = invitedTeam(account, me);
  return (
    <div className="tre-bar">
      <h3 role="status">
        {translate("invite")} · <bdi>{account.name}</bdi>
      </h3>
      {team ? (
        <strong>
          {translate("policyLabel", {
            required: team.threshold,
            total: team.members.length,
          })}
        </strong>
      ) : undefined}
    </div>
  );
}

function InviteHint({
  pending,
}: {
  pending: "added" | "hidden" | undefined;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  return pending ? (
    <p role="status" className="tre-row tre-muted">
      <Spinner />
      {translate(pending === "added" ? "invitationAdding" : "invitationHiding")}
    </p>
  ) : (
    <p>{translate("inviteHint")}</p>
  );
}

export function Invitation({
  account,
  isShort = false,
}: {
  account: SharedAccountView;
  isShort?: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { busy, errorKey, pending, answer } = useAnswer(account);
  const [isReviewed, setIsReviewed] = useState(!isShort);
  return (
    <section
      className="tre-panel tre-stack ui-card"
      aria-label={translate("invite")}
    >
      <Heading account={account} />
      <InvitedBy account={account} />
      <SameNameWarning account={account} />
      <ClosedNotice account={account} />
      {isReviewed && !account.isClosed ? (
        <div>
          <span className="tre-muted">{translate("address")}</span>
          <CopyValue value={account.address} />
        </div>
      ) : undefined}
      {isReviewed ? <Team account={account} /> : undefined}
      <Issue issue={errorKey} />
      <div className="tre-bar">
        <InviteHint pending={pending} />
        <div className="tre-row">
          <button
            type="button"
            className="tre-secondary"
            disabled={busy}
            onClick={() => {
              void answer("hidden");
            }}
          >
            {translate("hide")}
          </button>
          <button
            type="button"
            className="tre-primary"
            disabled={busy}
            onClick={() => {
              if (isReviewed) {
                void answer("added");
              } else {
                setIsReviewed(true);
              }
            }}
          >
            {translate(isReviewed ? "addToMine" : "reviewInvitation")}
          </button>
        </div>
      </div>
    </section>
  );
}

export function Invitations({
  accounts,
}: {
  accounts: readonly SharedAccountView[];
}): React.JSX.Element | undefined {
  return accounts.length > 0 ? (
    <div className="groups-invitations">
      {accounts.map((account) => (
        <Invitation key={account.id} account={account} isShort />
      ))}
    </div>
  ) : undefined;
}
