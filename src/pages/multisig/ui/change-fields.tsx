import React from "react";
import { useTranslation } from "react-i18next";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  CHANGE_KINDS,
  currentTeam,
  type ChangeDraft,
  type ChangeKind,
} from "../lib/team-change";
import { MAX_MEMBERS, MIN_MEMBERS } from "../lib/team-rules";
import { shortenStellarAddress } from "@/shared/lib/shorten-stellar-address";
import { usePeople } from "../model/use-people";
import { ContactOptions, MemberField } from "./member-fields";
import { NameField, Threshold } from "./policy";

const MENU_OFFSET = 6;
const MENU_PADDING = 12;

type Choice = { value: string; label: string; disabled?: boolean };

function ChoiceField(properties: {
  id: string;
  label: string;
  value: string;
  choices: Choice[];
  select: (value: string) => void;
  disabled: boolean;
}): React.JSX.Element {
  const { id, label, value, choices, select, disabled } = properties;
  return (
    <div className="tre-field">
      <label htmlFor={id}>{label}</label>
      <Select value={value} disabled={disabled} onValueChange={select}>
        <SelectTrigger id={id} className="tre-field-trigger">
          <SelectValue />
        </SelectTrigger>
        <SelectContent
          className="tre-menu"
          position="popper"
          sideOffset={MENU_OFFSET}
          collisionPadding={MENU_PADDING}
        >
          {choices.map((choice) => (
            <SelectItem
              key={choice.value}
              value={choice.value}
              disabled={choice.disabled}
            >
              {choice.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function isKindDisabled(account: SharedAccountView, kind: ChangeKind): boolean {
  const total = account.team?.members.length ?? 0;
  if (kind === "add") {
    return total >= MAX_MEMBERS;
  }
  return (kind === "remove" || kind === "threshold") && total <= MIN_MEMBERS;
}

export function ChooseKind(properties: {
  account: SharedAccountView;
  kind: ChangeKind;
  select: (kind: ChangeKind) => void;
  disabled: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { account, kind, select, disabled } = properties;
  return (
    <ChoiceField
      id="group-kind"
      label={translate("changeType")}
      value={kind}
      disabled={disabled}
      select={(value) => {
        select(value as ChangeKind);
      }}
      choices={CHANGE_KINDS.map((option) => ({
        value: option,
        label: translate(`change.${option}`),
        disabled: isKindDisabled(account, option),
      }))}
    />
  );
}

export function ChangeFields(properties: {
  account: SharedAccountView;
  change: ChangeDraft;
  update: (patch: Partial<ChangeDraft>) => void;
  issue: string | undefined;
  disabled: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { account, change, update, issue, disabled } = properties;
  const { me, nameOf } = usePeople(account);
  const { members } = currentTeam(account);
  const { kind } = change;
  return (
    <>
      {kind === "replace" || kind === "remove" ? (
        <ChoiceField
          id="group-current"
          label={translate("current")}
          value={change.selected}
          disabled={disabled}
          select={(selected) => {
            update({ selected });
          }}
          choices={members.map((address, index) => ({
            value: address,
            label: `${nameOf(address) ?? translate("member", { number: index + 1 })} · ${shortenStellarAddress(address)}`,
            disabled: address === me,
          }))}
        />
      ) : undefined}
      {kind === "add" || kind === "replace" ? (
        <>
          <ContactOptions />
          <MemberField
            id="group-incoming"
            label={translate("incoming")}
            member={change.incoming}
            change={(incoming) => {
              update({ incoming });
            }}
            issue={issue}
            disabled={disabled}
          />
        </>
      ) : undefined}
      {kind === "threshold" ? (
        <Threshold
          team={{ members, threshold: change.threshold }}
          change={(threshold) => {
            update({ threshold });
          }}
          disabled={disabled}
        />
      ) : undefined}
      {kind === "rename" ? (
        <NameField
          id="group-name"
          label={translate("name")}
          name={change.name}
          change={(name) => {
            update({ name });
          }}
          touched={issue !== undefined}
          disabled={disabled}
        />
      ) : undefined}
    </>
  );
}
