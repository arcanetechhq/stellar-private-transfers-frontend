import React from "react";
import {
  CircleAlert,
  KeyRound,
  LockKeyhole,
  Plus,
  RefreshCw,
  UserRound,
  Vault,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, Outlet, useLocation } from "react-router";
import { useWalletPrivateAddress } from "@/entities/private-address";
import {
  areSharedAccountsAvailable,
  refreshSharedAccounts,
  sharedAccountPaths,
  useSharedAccounts,
} from "@/features/shared-accounts";
import { Orbit } from "@/shared/ui/orbit";
import { Skeleton } from "@/shared/ui/skeleton";
import { LoadingTable } from "./asset-table";
import { ActionButton, Spinner } from "./primitives";
import "./styles/multisig.css";

const MEMBER_ICON_SIZE = 21;
const VAULT_ICON_SIZE = 42;
const TITLE_ICON_SIZE = 23;
const ICON_SIZE = 17;

export function Welcome(properties: {
  title: string;
  hint: string;
  alert?: boolean;
  details?: React.ReactNode;
  children?: React.ReactNode;
}): React.JSX.Element {
  return (
    <section className="groups-welcome">
      <div className="groups-welcome-symbol" aria-hidden="true">
        <span className="groups-welcome-member">
          <UserRound size={MEMBER_ICON_SIZE} />
        </span>
        <span className="groups-welcome-vault">
          <Vault size={VAULT_ICON_SIZE} strokeWidth={1.55} />
        </span>
        <span className="groups-welcome-member">
          <UserRound size={MEMBER_ICON_SIZE} />
        </span>
      </div>
      <h2>{properties.title}</h2>
      {properties.alert ? (
        <p className="groups-welcome-issue" role="alert">
          <CircleAlert size={ICON_SIZE} aria-hidden="true" />
          {properties.hint}
        </p>
      ) : (
        <p role="status">{properties.hint}</p>
      )}
      {properties.details}
      <div className="groups-welcome-actions">{properties.children}</div>
    </section>
  );
}

export function CreateLink(): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  return (
    <Link className="tre-primary" to={sharedAccountPaths.create}>
      <Plus size={ICON_SIZE} aria-hidden="true" />
      {translate("create")}
    </Link>
  );
}

export function Loading(): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  return (
    <>
      <div className="tre-identity tre-bar groups-loading-title">
        <div className="tre-row">
          <span className="tre-avatar">
            <Vault
              size={TITLE_ICON_SIZE}
              strokeWidth={1.7}
              aria-hidden="true"
            />
          </span>
          <div className="tre-title">
            <h2>{translate("title")}</h2>
            <div className="tre-row" role="status" aria-atomic="true">
              <Spinner />
              <span>{translate("loading")}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="tre-dashboard groups-loading" aria-hidden="true">
        <div className="tre-balance ui-card">
          <Orbit />
          <div className="balance-card__summary">
            <div className="tre-balance-label">{translate("portfolio")}</div>
            <Skeleton className="groups-loading-total" />
          </div>
          <dl className="tre-breakdown">
            {["available", "inRequests"].map((key) => (
              <div key={key}>
                <dt>{translate(key)}</dt>
                <dd>
                  <Skeleton className="groups-loading-amount" />
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="tre-list ui-card">
          <div className="tre-tabs">
            <span>{translate("queue")}</span>
            <span>{translate("history")}</span>
          </div>
          <ul>
            {["first", "second"].map((key) => (
              <li key={key} className="tre-entry">
                <Skeleton className="groups-loading-summary" />
                <Skeleton className="groups-loading-detail" />
              </li>
            ))}
          </ul>
        </div>
        <LoadingTable />
      </div>
    </>
  );
}

function Unlock(): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const wallet = useWalletPrivateAddress();
  if (wallet.registryStatus === "unregistered") {
    return (
      <Welcome title={translate("title")} hint={translate("registerHint")}>
        <button
          type="button"
          className="tre-primary"
          onClick={wallet.openRegistryRegistrationModal}
        >
          <KeyRound size={ICON_SIZE} aria-hidden="true" />
          {translate("register")}
        </button>
      </Welcome>
    );
  }
  if (wallet.registryStatus === "lookup_failed") {
    return (
      <Welcome
        title={translate("title")}
        hint={translate("errors.readFailed")}
        alert
      >
        <ActionButton
          className="tre-primary"
          run={wallet.refreshRegistryStatus}
          icon={<RefreshCw size={ICON_SIZE} aria-hidden="true" />}
        >
          {translate("tryAgain")}
        </ActionButton>
      </Welcome>
    );
  }
  if (wallet.registryStatus === "checking" || wallet.scalarHex) {
    return <Loading />;
  }
  return (
    <Welcome title={translate("title")} hint={translate("connectHint")}>
      <ActionButton
        className="tre-primary"
        run={() => wallet.ensureWalletScalar().catch(() => {})}
        icon={<LockKeyhole size={ICON_SIZE} aria-hidden="true" />}
      >
        {translate("connect")}
      </ActionButton>
    </Welcome>
  );
}

function GateContent(): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { status, errorKey } = useSharedAccounts();
  const { pathname } = useLocation();
  if (!areSharedAccountsAvailable()) {
    return (
      <Welcome title={translate("title")} hint={translate("notConfigured")} />
    );
  }
  switch (status) {
    case "locked": {
      return <Unlock />;
    }
    case "loading": {
      return pathname === sharedAccountPaths.create ? <Outlet /> : <Loading />;
    }
    case "failed": {
      return (
        <Welcome
          title={translate("title")}
          hint={translate(errorKey ?? "errors.readFailed")}
          alert
        >
          <ActionButton
            className="tre-primary"
            run={refreshSharedAccounts}
            icon={<RefreshCw size={ICON_SIZE} aria-hidden="true" />}
          >
            {translate("tryAgain")}
          </ActionButton>
        </Welcome>
      );
    }
    case "ready": {
      return <Outlet />;
    }
  }
}

export function MultisigLayout(): React.JSX.Element {
  return (
    <div className="workspace__inner tre-workspace groups-workspace">
      <GateContent />
    </div>
  );
}
