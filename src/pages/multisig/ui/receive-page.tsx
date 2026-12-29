import React, { useRef } from "react";
import {
  ArrowDownLeft,
  Check,
  Copy,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  refreshSharedAccounts,
  sharedAccountPaths,
} from "@/features/shared-accounts";
import { Orbit } from "@/shared/ui/orbit";
import { PaymentQrCode } from "@/shared/ui/payment-qr-code";
import { AccountScreen } from "./account-screen";
import { ActionButton, Notice, useCopy } from "./primitives";

const ICON_SIZE = 16;
const REFRESH_ICON_SIZE = 17;
const ENDING_LENGTH = 10;
const NOTE_ICON_SIZE = 19;

function ReceiveAddress({ address }: { address: string }): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { result, copy } = useCopy(address);
  const input = useRef<HTMLInputElement>(null);
  const label = translate("receiveAddress");
  const copyOrSelect = async () => {
    if (!(await copy())) {
      input.current?.focus();
      input.current?.select();
    }
  };
  const feedback = result === "selectToCopy" ? "copyManually" : result;
  return (
    <div className="tre-destination-details">
      <div className="tre-qr">
        <PaymentQrCode value={address} label={label} />
      </div>
      <div className="groups-receive-address">
        <label>
          <span>{label}</span>
          <bdi aria-hidden="true">…{address.slice(-ENDING_LENGTH)}</bdi>
          <input
            ref={input}
            className="tre-address"
            aria-label={label}
            dir="ltr"
            value={address}
            readOnly
            spellCheck={false}
            autoComplete="off"
            onFocus={(event) => {
              event.currentTarget.select();
            }}
          />
        </label>
        <ActionButton
          className="tre-primary"
          aria-label={translate(feedback ?? "copyAddress")}
          run={copyOrSelect}
          icon={
            result === "copied" ? (
              <Check size={ICON_SIZE} />
            ) : (
              <Copy size={ICON_SIZE} />
            )
          }
        >
          <span role="status">{translate(feedback ?? "copyAddress")}</span>
        </ActionButton>
      </div>
    </div>
  );
}

export function MultisigReceivePage(): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  return (
    <AccountScreen back={sharedAccountPaths.account} needsOpenAccount>
      {(account) => (
        <div className="tre-pair tre-receive groups-receive">
          <section className="tre-panel tre-destination ui-card">
            <div className="tre-card-art">
              <Orbit />
            </div>
            <header>
              <h2>
                <ArrowDownLeft aria-hidden="true" />
                {translate("receiveTitle")}
              </h2>
              <p>{translate("receiveHint")}</p>
            </header>
            <ReceiveAddress address={account.address} />
            <Notice>
              <p>{translate("publicPaymentLost")}</p>
            </Notice>
          </section>
          <section className="tre-panel groups-receive-check ui-card">
            <header>
              <h2>{translate("depositTitle")}</h2>
              <p>{translate("depositHint")}</p>
            </header>
            <div className="groups-receive-note">
              <ShieldCheck aria-hidden="true" size={NOTE_ICON_SIZE} />
              <div>
                <strong>{translate("sameAddress")}</strong>
                <p>{translate("sameAddressHint")}</p>
              </div>
            </div>
            <ActionButton
              className="tre-secondary"
              run={refreshSharedAccounts}
              icon={<RefreshCw aria-hidden="true" size={REFRESH_ICON_SIZE} />}
            >
              {translate("refreshBalance")}
            </ActionButton>
          </section>
        </div>
      )}
    </AccountScreen>
  );
}
