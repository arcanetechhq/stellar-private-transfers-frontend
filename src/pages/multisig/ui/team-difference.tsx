import React from "react";
import {
  ArrowRight,
  ArrowRightLeft,
  PenLine,
  ShieldCheck,
  UserMinus,
  UserPlus,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ChangeKind } from "../lib/team-change";
import {
  isAccountAddress,
  teamDifference,
  type TeamDraft,
} from "../lib/team-rules";
import type { People } from "../model/use-people";
import { CopyValue } from "./primitives";

const ICON_SIZE = 17;
const ARROW_SIZE = 15;

const CHANGE_ICONS = {
  add: UserPlus,
  remove: UserMinus,
  replace: ArrowRightLeft,
  threshold: ShieldCheck,
  rename: PenLine,
};

export function ChangeIcon({ kind }: { kind: ChangeKind }): React.JSX.Element {
  const Icon = CHANGE_ICONS[kind];
  return <Icon size={ICON_SIZE} aria-hidden="true" />;
}

function Persons(properties: {
  label: string;
  addresses: readonly string[];
  nameOf: People["nameOf"];
}): React.JSX.Element | undefined {
  const { label, addresses, nameOf } = properties;
  if (addresses.length === 0) {
    return undefined;
  }
  return (
    <div className="tre-wide">
      <dt>{label}</dt>
      {addresses.map((address) => (
        <dd key={address}>
          <span>{nameOf(address)}</span>
          {isAccountAddress(address) ? <CopyValue value={address} /> : "—"}
        </dd>
      ))}
    </div>
  );
}

export function TeamDifference(properties: {
  before: TeamDraft | undefined;
  next: TeamDraft;
  nameOf: People["nameOf"];
  rename?: { from: string; to: string };
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { before, next, nameOf, rename } = properties;
  const { leaving, joining, isSameSize, isSameThreshold } = teamDifference(
    before ?? next,
    next,
  );
  const policy = ({ threshold, members }: TeamDraft) =>
    translate("policy", { required: threshold, total: members.length });
  return (
    <dl className="tre-details">
      <Persons
        label={translate("leaving")}
        addresses={leaving}
        nameOf={nameOf}
      />
      <Persons
        label={translate("incoming")}
        addresses={joining}
        nameOf={nameOf}
      />
      {rename ? (
        <div className="tre-wide">
          <dt>{translate("name")}</dt>
          <dd>
            <bdi>{rename.from}</bdi>{" "}
            <ArrowRight size={ARROW_SIZE} aria-hidden="true" />{" "}
            <bdi>{rename.to || "—"}</bdi>
          </dd>
        </div>
      ) : undefined}
      {rename ? undefined : (
        <div>
          <dt>{translate("threshold")}</dt>
          <dd>
            {policy(before ?? next)}
            {isSameSize && isSameThreshold ? undefined : (
              <>
                {" "}
                <ArrowRight size={ARROW_SIZE} aria-hidden="true" />{" "}
                {policy(next)}
              </>
            )}
          </dd>
        </div>
      )}
    </dl>
  );
}
