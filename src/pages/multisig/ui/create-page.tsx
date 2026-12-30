import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router";
import {
  sharedAccountPaths,
  useSharedAccounts,
} from "@/features/shared-accounts";
import {
  firstInvalidMember,
  isValidName,
  namesOf,
  type TeamMemberDraft,
} from "../lib/team-rules";
import { useAction } from "../model/use-action";
import { usePeople } from "../model/use-people";
import { TeamFields } from "./member-fields";
import { NameField, PolicyCard, RosterItem, Threshold } from "./policy";
import {
  BackBar,
  BackButton,
  Confirmation,
  Issue,
  Notice,
  Spinner,
} from "./primitives";
import { RegistryKey, useRegistryKeys } from "./registry-keys";

type AccountDraft = {
  name: string;
  members: TeamMemberDraft[];
  threshold: number;
};

const NAME_ID = "group-name";
const DEFAULT_THRESHOLD = 2;

function MissingMembers({
  registry,
}: {
  registry: ReturnType<typeof useRegistryKeys>;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  const { failed, missing, retry } = registry;
  if (!failed && missing.length === 0) {
    return undefined;
  }
  return (
    <Notice>
      <p>{translate(failed ? "errors.unavailable" : "membersMissing")}</p>
      <button type="button" className="tre-secondary" onClick={retry}>
        {translate("checkAgain")}
      </button>
    </Notice>
  );
}

function Review(properties: {
  draft: AccountDraft;
  edit: () => void;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const navigate = useNavigate();
  const { draft, edit } = properties;
  const { name, members, threshold } = draft;
  const names = useMemo(() => namesOf(members), [members]);
  const people = usePeople({ names });
  const addresses = members.map(({ address }) => address);
  const registry = useRegistryKeys(addresses);
  const [checked, setChecked] = useState(false);
  const { busy, errorKey, run } = useAction();
  const isReady = registry.keys !== undefined && registry.missing.length === 0;
  const create = async () => {
    const account = await run((service) =>
      service.create({
        name: name.trim(),
        members: addresses,
        threshold,
        names,
      }),
    );
    if (account) {
      void navigate(sharedAccountPaths.account(account.id), { replace: true });
    }
  };
  return (
    <div className="tre-stack">
      <h2>{translate("review")}</h2>
      <p>{translate("reviewHint")}</p>
      <div className="tre-roster">
        <div className="tre-bar">
          <h3>{translate("members")}</h3>
        </div>
        <ol>
          {addresses.map((address, index) => (
            <RosterItem
              key={address}
              address={address}
              index={index}
              people={people}
              details={<RegistryKey keys={registry.keys} address={address} />}
            />
          ))}
        </ol>
      </div>
      <MissingMembers registry={registry} />
      <Confirmation checked={checked} change={setChecked} disabled={busy}>
        {translate("addressesChecked")}
      </Confirmation>
      {busy ? <p role="status">{translate("creating")}</p> : undefined}
      <Issue issue={errorKey} />
      <div className="tre-actions">
        <BackButton disabled={busy} back={edit}>
          {translate("edit")}
        </BackButton>
        <button
          type="button"
          className="tre-primary"
          disabled={busy || !checked || !isReady}
          aria-busy={busy}
          onClick={create}
        >
          {busy ? <Spinner /> : undefined}
          {translate("create")}
        </button>
      </div>
    </div>
  );
}

function focusFirstError(form: HTMLFormElement, draft: AccountDraft): boolean {
  if (!isValidName(draft.name)) {
    form.querySelector<HTMLInputElement>(`#${NAME_ID}`)?.focus();
    return true;
  }
  const invalid = firstInvalidMember(draft.members);
  if (invalid === -1) {
    return false;
  }
  form.querySelector<HTMLInputElement>(`#group-member-${invalid}`)?.focus();
  return true;
}

function SourceLink(): React.JSX.Element {
  const { accounts } = useSharedAccounts();
  const { state } = useLocation();
  const from = (state as { from?: string } | null)?.from;
  const source = accounts.find(({ id }) => id === from);
  return (
    <BackBar
      to={
        source ? sharedAccountPaths.account(source.id) : sharedAccountPaths.home
      }
      account={source}
    />
  );
}

export function MultisigCreatePage(): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { me } = usePeople();
  const [draft, setDraft] = useState<AccountDraft>(() => ({
    name: "",
    members: [
      { address: me, name: "" },
      { address: "", name: "" },
    ],
    threshold: DEFAULT_THRESHOLD,
  }));
  const [touched, setTouched] = useState(false);
  const [review, setReview] = useState(false);
  const { name, members, threshold } = draft;
  const team = { members: members.map(({ address }) => address), threshold };
  const update = (patch: Partial<AccountDraft>) => {
    setDraft({ ...draft, ...patch });
  };
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched(true);
    setReview(!focusFirstError(event.currentTarget, draft));
  };
  return (
    <>
      <SourceLink />
      <div className="tre-pair tre-members groups-compose">
        <section className="tre-panel ui-card">
          {review ? (
            <Review
              draft={draft}
              edit={() => {
                setReview(false);
              }}
            />
          ) : (
            <form className="tre-stack" onSubmit={submit}>
              <h2>{translate("create")}</h2>
              <p>{translate("createHint")}</p>
              <NameField
                id={NAME_ID}
                label={translate("name")}
                name={name}
                change={(value) => {
                  update({ name: value });
                }}
                touched={touched}
              />
              <TeamFields
                members={members}
                touched={touched}
                change={(next) => {
                  update({
                    members: next,
                    threshold: Math.min(next.length, threshold),
                  });
                }}
              />
              <Threshold
                team={team}
                change={(value) => {
                  update({ threshold: value });
                }}
              />
              <button type="submit" className="tre-primary">
                {translate("review")}
              </button>
            </form>
          )}
        </section>
        <PolicyCard name={name} team={team} />
      </div>
    </>
  );
}
