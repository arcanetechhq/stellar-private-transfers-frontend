import React, { useState } from "react";
import { PenLine } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { sharedAccountPaths } from "@/features/shared-accounts";
import { deadlineAfter, DEFAULT_TERM_DAYS } from "../lib/request-term";
import {
  changeIssue,
  currentTeam,
  firstChange,
  isFieldIssue,
  needsEveryone,
  nextTeam,
  removesMember,
  type ChangeDraft,
} from "../lib/team-change";
import { hasApprovedRequests } from "../lib/approved-requests";
import { namesOf } from "../lib/team-rules";
import { useAction } from "../model/use-action";
import { useWalletHint } from "../model/use-wallet-hint";
import { usePeople } from "../model/use-people";
import { AccountScreen } from "./account-screen";
import { ChangeFields, ChooseKind } from "./change-fields";
import { Confirmation, Issue, Notice, Spinner } from "./primitives";
import { RegistryKey, useRegistryKeys } from "./registry-keys";
import { ChangeIcon, TeamDifference } from "./team-difference";
import { TermField } from "./term-field";

const ICON_SIZE = 17;

function useChange(account: SharedAccountView) {
  const navigate = useNavigate();
  const [change, setChange] = useState(() => firstChange(account));
  const [days, setDays] = useState(DEFAULT_TERM_DAYS);
  const [touched, setTouched] = useState(false);
  const [checked, setChecked] = useState(false);
  const { busy, errorKey, run, reset } = useAction();
  const issue = changeIssue(account, change);
  const invites = change.kind === "add" || change.kind === "replace";
  const update = (patch: Partial<ChangeDraft>) => {
    reset();
    setChecked(false);
    setChange({ ...change, ...patch });
  };
  const rename = async () => {
    const isRenamed = await run(async (service) => {
      await service.rename(account.id, change.name.trim());
      return true;
    });
    if (isRenamed) {
      void navigate(sharedAccountPaths.members(account.id));
    }
  };
  const propose = async () => {
    const team = nextTeam(currentTeam(account), change);
    const requestId = await run((service) =>
      service.changeTeam(account.id, {
        ...team,
        expiresAt: deadlineAfter(days),
        names: invites ? namesOf([change.incoming]) : {},
      }),
    );
    if (requestId) {
      void navigate(sharedAccountPaths.request(account.id, requestId));
    }
  };
  const submit = async () => {
    setTouched(true);
    if (!issue) {
      await (change.kind === "rename" ? rename() : propose());
    }
  };
  return {
    change,
    update,
    days,
    setDays,
    touched,
    setTouched,
    checked,
    setChecked,
    busy,
    errorKey,
    issue,
    invites,
    submit,
  };
}

type ChangeState = ReturnType<typeof useChange>;

function KeyCheck({ state }: { state: ChangeState }): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { address } = state.change.incoming;
  const registry = useRegistryKeys([address]);
  return (
    <>
      <RegistryKey keys={registry.keys} address={address} />
      <Issue issue={registry.failed ? "errors.unavailable" : undefined} />
      <Confirmation
        checked={state.checked}
        change={state.setChecked}
        disabled={state.busy}
      >
        {translate("addressesChecked")}
      </Confirmation>
    </>
  );
}

function SubmitChange(properties: {
  state: ChangeState;
  disabled: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { state, disabled } = properties;
  const { busy, change, submit } = state;
  return (
    <button
      type="button"
      className="tre-primary"
      aria-busy={busy}
      disabled={busy || disabled}
      onClick={submit}
    >
      {busy ? <Spinner /> : <PenLine size={ICON_SIZE} />}
      {translate(change.kind === "rename" ? "saveName" : "submitProposal")}
    </button>
  );
}

function ChangeForm(properties: {
  account: SharedAccountView;
  state: ChangeState;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { account, state } = properties;
  const { change, issue, touched, busy, invites } = state;
  const isRename = change.kind === "rename";
  const needsCheck = invites && issue === undefined;
  const shownIssue = touched ? issue : undefined;
  const walletHint = useWalletHint(true);
  const hint = busy ? walletHint : "changeHint";
  return (
    <section className="tre-panel tre-stack ui-card">
      <h2>{translate("manage")}</h2>
      <ChooseKind
        account={account}
        kind={change.kind}
        disabled={busy}
        select={(kind) => {
          state.setTouched(false);
          state.update({ ...firstChange(account), kind });
        }}
      />
      <ChangeFields
        account={account}
        change={change}
        update={state.update}
        issue={shownIssue}
        disabled={busy}
      />
      {needsCheck ? <KeyCheck state={state} /> : undefined}
      {isRename ? undefined : (
        <TermField days={state.days} change={state.setDays} disabled={busy} />
      )}
      <p>{translate(isRename ? "renameHint" : hint)}</p>
      <Issue issue={isFieldIssue(shownIssue) ? undefined : shownIssue} />
      <Issue issue={state.errorKey} />
      <SubmitChange state={state} disabled={needsCheck && !state.checked} />
    </section>
  );
}

function ChangeEffects(properties: {
  account: SharedAccountView;
  change: ChangeDraft;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { account, change } = properties;
  const isRemoval = removesMember(change);
  return (
    <>
      {needsEveryone(currentTeam(account), change) ? (
        <Notice>
          <p>{translate("everyoneWarning")}</p>
        </Notice>
      ) : undefined}
      <p className="tre-muted">{translate("otherRequestsStay")}</p>
      {isRemoval && hasApprovedRequests(account) ? (
        <Notice>
          <p>{translate("approvalsStayWarning")}</p>
        </Notice>
      ) : undefined}
      <p className="tre-muted">{translate("sameAddressHint")}</p>
      {isRemoval ? (
        <Notice>
          <p>{translate("formerKeepsKey")}</p>
        </Notice>
      ) : undefined}
    </>
  );
}

function ChangeContent({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const state = useChange(account);
  const { change } = state;
  const { nameOf } = usePeople(account);
  const before = currentTeam(account);
  const isRename = change.kind === "rename";
  return (
    <div className="tre-pair groups-compose">
      <ChangeForm account={account} state={state} />
      <section className="tre-panel tre-stack ui-card">
        <h2>{translate(isRename ? "renamePreview" : "proposalPreview")}</h2>
        <strong className="tre-row">
          <ChangeIcon kind={change.kind} />
          {translate(`change.${change.kind}`)}
        </strong>
        <TeamDifference
          before={before}
          next={nextTeam(before, change)}
          nameOf={(address) =>
            address === change.incoming.address
              ? change.incoming.name
              : nameOf(address)
          }
          rename={
            isRename
              ? { from: account.teamName, to: change.name.trim() }
              : undefined
          }
        />
        {isRename ? undefined : (
          <ChangeEffects account={account} change={change} />
        )}
      </section>
    </div>
  );
}

export function MultisigChangePage(): React.JSX.Element {
  return (
    <AccountScreen back={sharedAccountPaths.account} needsOpenAccount>
      {(account) => <ChangeContent account={account} />}
    </AccountScreen>
  );
}
