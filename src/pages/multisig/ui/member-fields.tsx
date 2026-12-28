import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { selectContacts } from "@/entities/contact";
import { useAppSelector } from "@/store";
import {
  addressIssue,
  MAX_MEMBERS,
  MAX_NAME_LENGTH,
  MIN_MEMBERS,
  type TeamMemberDraft,
} from "../lib/team-rules";
import { CopyValue } from "./primitives";

const CONTACTS_LIST = "group-contacts";
const ICON_SIZE = 16;

export function ContactOptions(): React.JSX.Element {
  const contacts = useAppSelector(selectContacts);
  return (
    <datalist id={CONTACTS_LIST}>
      {contacts.map(({ id, name, stellarAddress }) => (
        <option key={id} value={stellarAddress}>
          {name}
        </option>
      ))}
    </datalist>
  );
}

type MemberFieldProperties = {
  id: string;
  label: string;
  member: TeamMemberDraft;
  change: (member: TeamMemberDraft) => void;
  issue: string | undefined;
  disabled?: boolean;
  children?: React.ReactNode;
};

export function MemberField(
  properties: MemberFieldProperties,
): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const contacts = useAppSelector(selectContacts);
  const { id, member, change, issue, disabled } = properties;
  const setAddress = (address: string) => {
    const contact = contacts.find((item) => item.stellarAddress === address);
    change({ address, name: contact?.name ?? member.name });
  };
  return (
    <div className="tre-field">
      <label htmlFor={id}>{properties.label}</label>
      <div className="tre-row">
        <input
          id={id}
          className="tre-address"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          list={CONTACTS_LIST}
          value={member.address}
          disabled={disabled}
          aria-invalid={Boolean(issue)}
          aria-describedby={issue ? `${id}-error` : undefined}
          placeholder={translate("addressHint")}
          onChange={(event) => {
            setAddress(event.target.value.trim());
          }}
        />
        {properties.children}
      </div>
      <input
        aria-label={translate("memberName", { member: properties.label })}
        maxLength={MAX_NAME_LENGTH}
        value={member.name}
        disabled={disabled}
        placeholder={translate("memberNameHint")}
        onChange={(event) => {
          change({ ...member, name: event.target.value });
        }}
      />
      {issue ? (
        <p className="tre-issue" role="alert" id={`${id}-error`}>
          {translate(issue)}
        </p>
      ) : undefined}
    </div>
  );
}

export function TeamFields(properties: {
  members: readonly TeamMemberDraft[];
  change: (members: TeamMemberDraft[]) => void;
  touched: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { members, change, touched } = properties;
  const [me, ...others] = members;
  const addresses = members.map(({ address }) => address);
  return (
    <fieldset className="tre-stack">
      <legend>{translate("members")}</legend>
      <ContactOptions />
      <div className="tre-self tre-field">
        <small>{translate("you")}</small>
        <CopyValue value={me.address} />
        <input
          aria-label={translate("ownName")}
          maxLength={MAX_NAME_LENGTH}
          value={me.name}
          placeholder={translate("ownNameHint")}
          onChange={(event) => {
            change([{ ...me, name: event.target.value }, ...others]);
          }}
        />
      </div>
      {others.map((member, index) => (
        <MemberField
          key={index}
          id={`group-member-${index + 1}`}
          label={translate("member", { number: index + MIN_MEMBERS })}
          member={member}
          change={(next) => {
            change(members.with(index + 1, next));
          }}
          issue={
            touched
              ? addressIssue(member.address, addresses.slice(0, index + 1))
              : undefined
          }
        >
          {members.length > MIN_MEMBERS ? (
            <button
              type="button"
              className="tre-icon"
              aria-label={translate("remove", { number: index + MIN_MEMBERS })}
              onClick={() => {
                change(members.toSpliced(index + 1, 1));
              }}
            >
              <Trash2 aria-hidden="true" size={ICON_SIZE} />
            </button>
          ) : undefined}
        </MemberField>
      ))}
      {members.length < MAX_MEMBERS ? (
        <button
          type="button"
          className="tre-text"
          onClick={() => {
            change([...members, { address: "", name: "" }]);
          }}
        >
          <Plus size={ICON_SIZE} />
          {translate("add")}
        </button>
      ) : undefined}
    </fieldset>
  );
}
