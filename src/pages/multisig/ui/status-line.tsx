import React from "react";
import { useTranslation } from "react-i18next";

export function StatusLine(properties: {
  children: React.ReactNode;
  id?: string;
  issue?: string;
  values?: Record<string, string>;
  outcome?: "confirmed";
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { children, id = "gd-message", issue, values, outcome } = properties;
  return (
    <p
      id={id}
      role={issue ? "alert" : "status"}
      className="tre-muted"
      data-outcome={issue ? undefined : outcome}
    >
      {issue ? translate(issue, values) : children}
    </p>
  );
}
