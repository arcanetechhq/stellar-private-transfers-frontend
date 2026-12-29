import React from "react";
import { useTranslation } from "react-i18next";
import type {
  SharedAccountRequest,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";
import { teamDifference, type TeamDraft } from "../lib/team-rules";
import { usePeople } from "../model/use-people";

export function ChangeLine(properties: {
  account: SharedAccountView;
  request: SharedAccountRequest;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  const { account, request } = properties;
  const { labelOf } = usePeople(account);
  const { formerTeam, newTeam } = request;
  if (!newTeam) {
    return undefined;
  }
  const policy = ({ threshold, members }: TeamDraft) =>
    translate("policy", { required: threshold, total: members.length });
  const namesOf = (addresses: readonly string[]) =>
    addresses.map((address) => labelOf(address)).join(", ");
  if (!formerTeam) {
    return (
      <span className="tre-destinations">
        {translate("policyLabel", {
          required: newTeam.threshold,
          total: newTeam.members.length,
        })}
      </span>
    );
  }
  const { joining, leaving, isSameSize, isSameThreshold } = teamDifference(
    formerTeam,
    newTeam,
  );
  const parts = [
    ...(joining.length > 0
      ? [translate("joined", { names: namesOf(joining) })]
      : []),
    ...(leaving.length > 0
      ? [translate("left", { names: namesOf(leaving) })]
      : []),
    ...(isSameSize && isSameThreshold
      ? []
      : [
          translate("rule", {
            before: policy(formerTeam),
            after: policy(newTeam),
          }),
        ]),
  ];
  return <span className="tre-destinations">{parts.join(" · ")}</span>;
}
