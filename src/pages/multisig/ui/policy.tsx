import React from "react";
import { Check, Clock3, ShieldCheck, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Orbit } from "@/shared/ui/orbit";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  isValidName,
  MAX_NAME_LENGTH,
  MIN_MEMBERS,
  type TeamDraft,
} from "../lib/team-rules";
import { shortenStellarAddress } from "@/shared/lib/shorten-stellar-address";
import type { People } from "../model/use-people";
import { CopyValue, Notice } from "./primitives";

const TITLE_ICON_SIZE = 22;
const VOTE_ICON_SIZE = 15;
const CLOCK_ICON_SIZE = 14;
const MENU_OFFSET = 6;
const MENU_PADDING = 12;

export function NameField(properties: {
  id: string;
  label: string;
  name: string;
  change: (name: string) => void;
  touched: boolean;
  disabled?: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { id, name } = properties;
  const invalid = properties.touched && !isValidName(name);
  return (
    <div className="tre-field">
      <label htmlFor={id}>{properties.label}</label>
      <input
        id={id}
        maxLength={MAX_NAME_LENGTH}
        value={name}
        placeholder={translate("nameHint")}
        disabled={properties.disabled}
        aria-invalid={invalid}
        aria-describedby={invalid ? `${id}-error` : undefined}
        onChange={(event) => {
          properties.change(event.target.value);
        }}
      />
      {invalid ? (
        <p className="tre-issue" role="alert" id={`${id}-error`}>
          {translate("invalidName")}
        </p>
      ) : undefined}
    </div>
  );
}

export function Threshold(properties: {
  team: TeamDraft;
  change: (value: number) => void;
  disabled?: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { threshold, members } = properties.team;
  const total = members.length;
  const choices = Array.from(
    { length: total - 1 },
    (_unused, index) => index + MIN_MEMBERS,
  );
  return (
    <div className="tre-field">
      <label htmlFor="group-threshold">{translate("threshold")}</label>
      <Select
        value={String(threshold)}
        disabled={properties.disabled}
        onValueChange={(value) => {
          properties.change(Number(value));
        }}
      >
        <SelectTrigger id="group-threshold" className="tre-field-trigger">
          <SelectValue>
            {translate("policy", { required: threshold, total })}
          </SelectValue>
        </SelectTrigger>
        <SelectContent
          className="tre-menu tre-menu-small"
          position="popper"
          sideOffset={MENU_OFFSET}
          collisionPadding={MENU_PADDING}
        >
          {choices.map((required) => (
            <SelectItem key={required} value={String(required)}>
              {translate("policy", { required, total })}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {threshold === total ? (
        <Notice>
          <p>{translate("everyoneWarning")}</p>
        </Notice>
      ) : undefined}
    </div>
  );
}

export function PolicyCard(properties: {
  name: string;
  team: TeamDraft;
  children?: React.ReactNode;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { threshold, members } = properties.team;
  return (
    <section className="tre-panel tre-policy-summary ui-card">
      <div className="tre-card-art">
        <Orbit />
      </div>
      <h2>
        <ShieldCheck size={TITLE_ICON_SIZE} aria-hidden="true" />
        <bdi>{properties.name || translate("nameHint")}</bdi>
      </h2>
      <div className="tre-threshold">
        <span>{translate("threshold")}</span>
        <strong>
          {translate("policy", { required: threshold, total: members.length })}
        </strong>
      </div>
      <p>{translate("approvalHint")}</p>
      {properties.children}
    </section>
  );
}

export type VoteState = "yes" | "no" | "waiting" | "none";

export function Vote(properties: {
  state: VoteState;
  children: React.ReactNode;
}): React.JSX.Element {
  const { state, children } = properties;
  if (state === "yes") {
    return (
      <span className="tre-vote" data-yes="true">
        <Check size={VOTE_ICON_SIZE} />
        {children}
      </span>
    );
  }
  if (state === "no") {
    return (
      <span className="tre-vote" data-no="true">
        <X size={VOTE_ICON_SIZE} />
        {children}
      </span>
    );
  }
  return (
    <span className="tre-vote">
      {state === "waiting" ? <Clock3 size={CLOCK_ICON_SIZE} /> : undefined}
      {children}
    </span>
  );
}

export function RosterItem(properties: {
  address: string;
  index: number | undefined;
  people: People;
  children?: React.ReactNode;
  details?: React.ReactNode;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { address, people, index } = properties;
  const name =
    people.nameOf(address) ??
    (index === undefined
      ? shortenStellarAddress(address)
      : translate("member", { number: index + 1 }));
  return (
    <li>
      <div className="tre-bar">
        <span className="tre-row">
          <strong>
            <bdi>{name}</bdi>
          </strong>
          {address === people.me ? (
            <small className="tre-you">{translate("you")}</small>
          ) : undefined}
        </span>
        {properties.children}
      </div>
      <CopyValue value={address} />
      {properties.details}
    </li>
  );
}
