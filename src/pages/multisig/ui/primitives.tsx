import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, Copy, Loader2, Vault } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { shortenStellarAddress } from "@/shared/lib/shorten-stellar-address";
import { AssetRowIcon } from "@/shared/ui/asset-row-icon";
import { formatAmount } from "../lib/format";
import type { AssetLabel } from "../model/use-account-assets";

const FEEDBACK_MS = 2200;
const ICON_SIZE = 15;
const LARGE_ICON_SIZE = 17;
const CONTEXT_ICON_SIZE = 16;

type CopyResult = "copied" | "selectToCopy";

export function useCopy(value: string) {
  const [result, setResult] = useState<CopyResult>();
  useEffect(() => {
    if (!result) {
      return;
    }
    const timer = setTimeout(() => {
      setResult(undefined);
    }, FEEDBACK_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [result]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setResult("copied");
      return true;
    } catch {
      setResult("selectToCopy");
      return false;
    }
  };
  return { result, copy };
}

export function CopyValue(properties: {
  value: string;
  compact?: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { value, compact } = properties;
  const { result, copy } = useCopy(value);
  const isShort = compact && result !== "selectToCopy";
  return (
    <span className="tre-copy">
      <bdi title={value}>{isShort ? shortenStellarAddress(value) : value}</bdi>
      <button
        type="button"
        className="tre-icon"
        aria-label={translate("copy", { value })}
        onClick={copy}
      >
        {result === "copied" ? (
          <Check size={ICON_SIZE} />
        ) : (
          <Copy size={ICON_SIZE} />
        )}
      </button>
      {result ? <small role="status">{translate(result)}</small> : undefined}
    </span>
  );
}

export function AssetIcon({ asset }: { asset: AssetLabel }): React.JSX.Element {
  return (
    <AssetRowIcon
      key={asset.contract}
      ticker={asset.ticker}
      logoUrl={asset.logoUrl}
    />
  );
}

export function Money(properties: {
  amount: bigint;
  asset: AssetLabel;
  hidden?: boolean;
}): React.JSX.Element {
  const { amount, asset, hidden } = properties;
  return (
    <bdi>
      {hidden ? "••••" : formatAmount(amount)} {asset.ticker}
    </bdi>
  );
}

export function BackLink(properties: {
  to: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <Link className="tre-back" to={properties.to}>
      <ChevronLeft size={LARGE_ICON_SIZE} />
      {properties.children}
    </Link>
  );
}

export function BackButton(properties: {
  disabled: boolean;
  back: () => void;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <button
      type="button"
      className="tre-back"
      disabled={properties.disabled}
      onClick={properties.back}
    >
      <ChevronLeft size={LARGE_ICON_SIZE} aria-hidden="true" />
      {properties.children}
    </button>
  );
}

export function BackBar(properties: {
  to: string;
  account: Pick<SharedAccountView, "name"> | undefined;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { to, account } = properties;
  return (
    <div className="tre-bar">
      <BackLink to={to}>
        {translate(account ? "back" : "backToMultisig")}
      </BackLink>
      {account ? (
        <strong className="tre-context">
          <Vault size={CONTEXT_ICON_SIZE} />
          <bdi>{account.name}</bdi>
        </strong>
      ) : undefined}
    </div>
  );
}

export function Spinner(): React.JSX.Element {
  return (
    <Loader2
      size={LARGE_ICON_SIZE}
      aria-hidden="true"
      className="animate-spin"
    />
  );
}

type ActionButtonProperties = Omit<
  React.ComponentPropsWithoutRef<"button">,
  "type" | "onClick"
> & {
  run: () => unknown;
  icon?: React.ReactNode;
};

export function ActionButton(
  properties: ActionButtonProperties,
): React.JSX.Element {
  const { run, icon, disabled, children, ...rest } = properties;
  const [pending, setPending] = useState(false);
  const running = useRef(false);
  const submit = async () => {
    if (disabled || running.current) {
      return;
    }
    running.current = true;
    setPending(true);
    try {
      await run();
    } finally {
      running.current = false;
      setPending(false);
    }
  };
  return (
    <button
      {...rest}
      type="button"
      disabled={disabled || pending}
      onClick={submit}
      aria-busy={pending || undefined}
    >
      {pending ? <Spinner /> : icon}
      {children}
    </button>
  );
}

export function Issue({
  issue,
}: {
  issue: string | undefined;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  return issue ? (
    <p role="alert" className="tre-issue">
      {translate(issue)}
    </p>
  ) : undefined;
}

export function Confirmation(properties: {
  checked: boolean;
  change: (checked: boolean) => void;
  children: React.ReactNode;
  disabled?: boolean;
}): React.JSX.Element {
  return (
    <label className="groups-confirmation">
      <input
        type="checkbox"
        checked={properties.checked}
        disabled={properties.disabled}
        onChange={(event) => {
          properties.change(event.target.checked);
        }}
      />
      <span>{properties.children}</span>
    </label>
  );
}

export function Notice(properties: {
  tone?: "warning" | "danger";
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div
      className="groups-notice"
      data-tone={properties.tone ?? "warning"}
      role="note"
    >
      {properties.children}
    </div>
  );
}
