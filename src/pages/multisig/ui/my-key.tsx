import React from "react";
import { useTranslation } from "react-i18next";
import { usePeople } from "../model/use-people";
import { CopyValue, Issue } from "./primitives";
import { RegistryKey, useRegistryKeys } from "./registry-keys";

export function MyKey(): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { me } = usePeople();
  const { keys, failed } = useRegistryKeys([me]);
  return (
    <details className="tre-panel ui-card groups-hidden">
      <summary>{translate("myKeyTitle")}</summary>
      <div className="tre-stack groups-my-key">
        <p className="tre-muted">{translate("myKeyHint")}</p>
        <CopyValue value={me} />
        <RegistryKey keys={keys} address={me} failed={failed} />
        <Issue issue={failed ? "errors.unavailable" : undefined} />
      </div>
    </details>
  );
}
