import React, { useState } from "react";
import { LockKeyhole } from "lucide-react";
import { useTranslation } from "react-i18next";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useAppSelector } from "@/store";
import { useInvoiceHistory } from "../lib/use-invoice-history";
import { History } from "./history";
import { HistoryDetails } from "./history-details";
import { NewPaymentNotice } from "./new-payment-notice";
import { HistoryLoading, UnlockHistory } from "./unlock-history";

function NoWallet(): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  return (
    <section className="pl-history-access ui-card">
      <span className="pl-lock">
        <LockKeyhole size={20} aria-hidden="true" />
      </span>
      <div>
        <h2>{translate("history.title")}</h2>
        <p>{translate("history.walletHint")}</p>
      </div>
    </section>
  );
}

function HistoryWarning(properties: {
  refresh: () => Promise<unknown>;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  return (
    <div className="pl-message ui-card" role="alert">
      <p>{translate("history.loadFailed")}</p>
      <button
        type="button"
        className="pl-secondary"
        onClick={() => {
          void properties.refresh();
        }}
      >
        {translate("retry")}
      </button>
    </div>
  );
}

function OwnHistory(properties: {
  accountAddress: string;
}): React.JSX.Element {
  const { accountAddress } = properties;
  const { history, refresh, unlock } = useInvoiceHistory(accountAddress);
  const [selected, setSelected] = useState<string>();
  if (!history) {
    return <HistoryLoading />;
  }
  if (!history.isUnlocked) {
    return <UnlockHistory unlock={unlock} />;
  }
  const { invoices, hasFailed } = history;
  const invoice = invoices?.find((item) => item.invoiceId === selected);
  return (
    <>
      <NewPaymentNotice invoices={invoices} open={setSelected} />
      {hasFailed ? <HistoryWarning refresh={refresh} /> : undefined}
      {invoices ? (
        <History invoices={invoices} open={setSelected} />
      ) : undefined}
      {invoice ? (
        <HistoryDetails
          invoice={invoice}
          accountAddress={accountAddress}
          close={() => {
            setSelected(undefined);
          }}
          refresh={refresh}
        />
      ) : undefined}
    </>
  );
}

export function MyInvoices(): React.JSX.Element {
  const wallet = useAppSelector(selectWalletPublicKey)?.trim();
  return wallet ? (
    <OwnHistory key={wallet} accountAddress={wallet} />
  ) : (
    <NoWallet />
  );
}
