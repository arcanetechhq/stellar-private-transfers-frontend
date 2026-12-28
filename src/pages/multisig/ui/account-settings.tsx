import React, { useState } from "react";
import { Download, ExternalLink, EyeOff, PenLine } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import exitPageUrl from "@arcanetech/privacy-sdk-stellar/exit/page.html?url";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { sharedAccountPaths } from "@/features/shared-accounts";
import { isValidName } from "../lib/team-rules";
import { fileNameOf, saveTextFile } from "../lib/save-file";
import { useAction } from "../model/use-action";
import { NameField } from "./policy";
import { Issue, Spinner } from "./primitives";

const ICON_SIZE = 16;
const EXIT_PAGE_NAME = "arcane-shared-account-exit.html";

function OwnName({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const [name, setName] = useState(account.name);
  const [touched, setTouched] = useState(false);
  const { busy, errorKey, run } = useAction();
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (isValidName(name)) {
      const isTeamName = name.trim() === account.teamName;
      await run((service) =>
        service.setOwnName(account.id, isTeamName ? "" : name.trim()),
      );
    }
  };
  return (
    <form className="tre-stack" onSubmit={save}>
      <h3>{translate("ownAccountName")}</h3>
      <NameField
        id="own-account-name"
        label={translate("name")}
        name={name}
        change={setName}
        touched={touched}
        disabled={busy}
      />
      <p className="tre-muted">
        {translate("ownAccountNameHint", { name: account.teamName })}
      </p>
      <Issue issue={errorKey} />
      <button type="submit" className="tre-secondary" disabled={busy}>
        {busy ? <Spinner /> : <PenLine size={ICON_SIZE} aria-hidden="true" />}
        {translate("saveName")}
      </button>
    </form>
  );
}

function CopyAndExit({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { busy, errorKey, run } = useAction();
  const save = async () => {
    const text = await run((service) => service.exportCopy(account.id));
    if (text !== undefined) {
      saveTextFile(`${fileNameOf(account.name)}-copy.json`, {
        text,
        type: "application/json",
      });
    }
  };
  return (
    <div className="tre-stack">
      <h3>{translate("exitTitle")}</h3>
      <p>{translate("exitHint")}</p>
      <p className="tre-muted">{translate("copyHint")}</p>
      <Issue issue={errorKey} />
      <button
        type="button"
        className="tre-secondary"
        disabled={busy}
        onClick={save}
      >
        {busy ? <Spinner /> : <Download size={ICON_SIZE} aria-hidden="true" />}
        {translate("downloadCopy")}
      </button>
      <a className="tre-text" href={exitPageUrl} download={EXIT_PAGE_NAME}>
        <Download size={ICON_SIZE} aria-hidden="true" />
        {translate("downloadExit")}
      </a>
      <a
        className="tre-text"
        href={exitPageUrl}
        target="_blank"
        rel="noreferrer"
      >
        <ExternalLink size={ICON_SIZE} aria-hidden="true" />
        {translate("openExit")}
      </a>
    </div>
  );
}

function HideAccount({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const navigate = useNavigate();
  const { busy, errorKey, run } = useAction();
  const hide = async () => {
    const isHidden = await run(async (service) => {
      await service.setStatus(account.id, "hidden");
      return true;
    });
    if (isHidden) {
      void navigate(sharedAccountPaths.home);
    }
  };
  return (
    <div className="tre-bar">
      <p className="tre-muted">{translate("hideHint")}</p>
      <Issue issue={errorKey} />
      <button type="button" className="tre-text" disabled={busy} onClick={hide}>
        <EyeOff size={ICON_SIZE} aria-hidden="true" />
        {translate("hide")}
      </button>
    </div>
  );
}

export function AccountSettings({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element {
  return (
    <section className="tre-panel tre-stack ui-card">
      <div className="tre-split">
        <OwnName account={account} />
        <CopyAndExit account={account} />
      </div>
      {account.status === "hidden" ? undefined : (
        <HideAccount account={account} />
      )}
    </section>
  );
}
