import React from "react";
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
const NOTE_ICON_SIZE = 19;

function ReceiveAddress({ address }: { address: string }): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { result, copy } = useCopy(address);
  return (
    <div className="tre-destination-details">
      <div className="tre-qr">
        <PaymentQrCode value={address} label={translate("address")} />
      </div>
      <div className="tre-destination-address">
        <span>{translate("address")}</span>
        <span className="tre-copy">
          <bdi>{address}</bdi>
          <ActionButton
            className="tre-primary"
            run={copy}
            icon={
              result === "copied" ? (
                <Check size={ICON_SIZE} />
              ) : (
                <Copy size={ICON_SIZE} />
              )
            }
          >
            <span role="status">{translate(result ?? "copyAddress")}</span>
          </ActionButton>
        </span>
      </div>
    </div>
  );
}

export function MultisigReceivePage(): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  return (
    <AccountScreen
      back={{ to: sharedAccountPaths.account, label: "back" }}
      needsOpenAccount
    >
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
              icon={<RefreshCw aria-hidden="true" size={ICON_SIZE} />}
            >
              {translate("refreshBalance")}
            </ActionButton>
          </section>
        </div>
      )}
    </AccountScreen>
  );
}
