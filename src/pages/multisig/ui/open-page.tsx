import React, { useCallback, useEffect, useState } from "react";
import { FileUp } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import {
  forgetReceivedText,
  passedTextOf,
  readPassedFile,
  sharedAccountPaths,
  useReceivedText,
} from "@/features/shared-accounts";
import { useAction } from "../model/use-action";
import { BackLink, Issue, Spinner } from "./primitives";

const ICON_SIZE = 16;

function useOpenText() {
  const navigate = useNavigate();
  const { busy, errorKey, run } = useAction();
  const open = useCallback(
    async (text: string) => {
      const opened = await run((service) => service.openFile(text));
      if (opened) {
        const { accountId, requestId } = opened;
        void navigate(
          requestId
            ? sharedAccountPaths.request(accountId, requestId)
            : sharedAccountPaths.account(accountId),
          { replace: true },
        );
      }
    },
    [navigate, run],
  );
  return { busy, errorKey, open };
}

function FileField(properties: {
  busy: boolean;
  open: (text: string) => Promise<void>;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { busy, open } = properties;
  return (
    <div className="tre-field">
      <label htmlFor="passed-file">{translate("pass.file")}</label>
      <input
        id="passed-file"
        type="file"
        disabled={busy}
        onChange={async (event) => {
          const [file] = event.target.files ?? [];
          if (file) {
            await open(await readPassedFile(file));
          }
        }}
      />
    </div>
  );
}

function TextField(properties: {
  initial: string;
  busy: boolean;
  open: (text: string) => Promise<void>;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { initial, busy, open } = properties;
  const [value, setValue] = useState(initial);
  return (
    <form
      className="tre-stack"
      onSubmit={(event) => {
        event.preventDefault();
        void open(passedTextOf(value));
      }}
    >
      <div className="tre-field">
        <label htmlFor="passed-text">{translate("pass.link")}</label>
        <input
          id="passed-text"
          type="text"
          autoComplete="off"
          value={value}
          disabled={busy}
          onChange={(event) => {
            setValue(event.target.value);
          }}
        />
      </div>
      <button
        type="submit"
        className="tre-primary"
        disabled={busy || value.trim() === ""}
      >
        {busy ? <Spinner /> : <FileUp size={ICON_SIZE} aria-hidden="true" />}
        {translate("pass.openAction")}
      </button>
    </form>
  );
}

export function MultisigOpenPage(): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const received = useReceivedText();
  const [linked, setLinked] = useState("");
  const { busy, errorKey, open } = useOpenText();
  useEffect(() => {
    if (received !== undefined) {
      setLinked(received);
      forgetReceivedText();
      void open(received);
    }
  }, [received, open]);
  return (
    <>
      <BackLink to={sharedAccountPaths.home}>
        {translate("backToMultisig")}
      </BackLink>
      <section className="tre-panel tre-stack ui-card" aria-busy={busy}>
        <h2>{translate("pass.openTitle")}</h2>
        <p className="tre-muted">{translate("pass.openHint")}</p>
        <Issue issue={errorKey} />
        <FileField busy={busy} open={open} />
        <TextField key={linked} initial={linked} busy={busy} open={open} />
      </section>
    </>
  );
}
