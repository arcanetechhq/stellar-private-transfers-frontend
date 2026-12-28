import React, { useState } from "react";
import { Download, Link2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type {
  SharedAccountsService,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";
import { passedLink, useSharedAccounts } from "@/features/shared-accounts";
import { fileNameOf, saveTextFile } from "../lib/save-file";
import { useAction } from "../model/use-action";
import { ActionButton, Issue, Notice } from "./primitives";
import type { RequestProperties } from "./request-properties";

const ICON_SIZE = 16;
const STOPPED: ReadonlySet<string> = new Set(["cancelled", "declined"]);

type LinkResult = "linkCopied" | "linkTooLong" | "linkNotCopied";

async function copyLink(text: string): Promise<LinkResult> {
  const link = passedLink(globalThis.location.origin, text);
  if (!link) {
    return "linkTooLong";
  }
  try {
    await navigator.clipboard.writeText(link);
    return "linkCopied";
  } catch {
    return "linkNotCopied";
  }
}

function PassButtons(properties: {
  fileName: string;
  read: (service: SharedAccountsService) => Promise<string>;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { fileName, read } = properties;
  const { busy, errorKey, run } = useAction();
  const [result, setResult] = useState<LinkResult>();
  const save = async () => {
    setResult(undefined);
    const text = await run(read);
    if (text !== undefined) {
      saveTextFile(fileName, { text, type: "text/plain" });
    }
  };
  const copy = async () => {
    setResult(undefined);
    const text = await run(read);
    if (text !== undefined) {
      setResult(await copyLink(text));
    }
  };
  return (
    <>
      <div className="tre-actions">
        <ActionButton
          className="tre-secondary"
          disabled={busy}
          run={save}
          icon={<Download size={ICON_SIZE} aria-hidden="true" />}
        >
          {translate("pass.save")}
        </ActionButton>
        <ActionButton
          className="tre-secondary"
          disabled={busy}
          run={copy}
          icon={<Link2 size={ICON_SIZE} aria-hidden="true" />}
        >
          {translate("pass.copyLink")}
        </ActionButton>
      </div>
      <Issue issue={errorKey} />
      {result ? <p role="status">{translate(`pass.${result}`)}</p> : undefined}
    </>
  );
}

function PassOn(properties: {
  isNeeded: boolean;
  hint: string;
  children: React.ReactNode;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { isNeeded, hint, children } = properties;
  return isNeeded ? (
    <Notice>
      <p role="status">{hint}</p>
      {children}
    </Notice>
  ) : (
    <details>
      <summary className="tre-muted">{translate("pass.another")}</summary>
      <div className="tre-stack">
        <p className="tre-muted">{hint}</p>
        {children}
      </div>
    </details>
  );
}

export function PassRequest({
  account,
  request,
}: RequestProperties): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  const { isExchangeReachable } = useSharedAccounts();
  const isStopped = STOPPED.has(request.status);
  if (request.status !== "open" && !(isStopped && request.isUnsent)) {
    return undefined;
  }
  const isNeeded = request.isUnsent || !isExchangeReachable;
  return (
    <PassOn
      isNeeded={isNeeded}
      hint={translate(isNeeded ? "pass.requestNeeded" : "pass.requestHint")}
    >
      <PassButtons
        fileName={`${fileNameOf(account.name)}-request.txt`}
        read={(service) => service.exportRequest(account.id, request.id)}
      />
    </PassOn>
  );
}

export function PassInvitation({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  if (!account.canExportInvitation || account.isClosed) {
    return undefined;
  }
  const isNeeded = account.unsentInvitations > 0;
  return (
    <PassOn
      isNeeded={isNeeded}
      hint={translate(
        isNeeded ? "pass.invitationNeededHere" : "pass.invitationHint",
      )}
    >
      <PassButtons
        fileName={`${fileNameOf(account.name)}-invitation.txt`}
        read={(service) => service.exportInvitation(account.id)}
      />
    </PassOn>
  );
}

export function ExchangeNotice(): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  const { isExchangeReachable } = useSharedAccounts();
  return isExchangeReachable ? undefined : (
    <Notice>
      <p role="status">{translate("pass.exchangeDown")}</p>
    </Notice>
  );
}
