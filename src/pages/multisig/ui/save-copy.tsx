import React, { useState } from "react";
import { Download } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { passwordIssue, type CopyPassword } from "../lib/copy-password";
import { fileNameOf, saveTextFile } from "../lib/save-file";
import { useAction } from "../model/use-action";
import { Issue, Spinner } from "./primitives";

const ICON_SIZE = 16;
const EMPTY: CopyPassword = { first: "", second: "" };

function PasswordField(properties: {
  id: string;
  label: string;
  value: string;
  disabled: boolean;
  change: (value: string) => void;
}): React.JSX.Element {
  const { id, label, value, disabled, change } = properties;
  return (
    <div className="tre-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="password"
        autoComplete="new-password"
        value={value}
        disabled={disabled}
        onChange={(event) => {
          change(event.target.value);
        }}
      />
    </div>
  );
}

function useSaveCopy(account: SharedAccountView) {
  const [password, setPassword] = useState(EMPTY);
  const [touched, setTouched] = useState(false);
  const { busy, errorKey, run } = useAction();
  const issue = passwordIssue(password);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setTouched(true);
    const text = issue
      ? undefined
      : await run((service) => service.exportCopy(account.id, password.first));
    if (text !== undefined) {
      saveTextFile(`${fileNameOf(account.name)}-copy.json`, {
        text,
        type: "application/json",
      });
      setPassword(EMPTY);
      setTouched(false);
    }
  };
  return {
    password,
    setPassword,
    busy,
    save,
    issue: touched && issue ? issue : errorKey,
  };
}

export function SaveCopy({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { password, setPassword, busy, save, issue } = useSaveCopy(account);
  return (
    <form className="tre-stack" onSubmit={save}>
      <p className="tre-muted">{translate("copyHint")}</p>
      <PasswordField
        id="copy-password"
        label={translate("copyPassword")}
        value={password.first}
        disabled={busy}
        change={(first) => {
          setPassword({ ...password, first });
        }}
      />
      <PasswordField
        id="copy-password-again"
        label={translate("copyPasswordAgain")}
        value={password.second}
        disabled={busy}
        change={(second) => {
          setPassword({ ...password, second });
        }}
      />
      <Issue issue={issue} />
      <button type="submit" className="tre-secondary" disabled={busy}>
        {busy ? <Spinner /> : <Download size={ICON_SIZE} aria-hidden="true" />}
        {translate("downloadCopy")}
      </button>
    </form>
  );
}
