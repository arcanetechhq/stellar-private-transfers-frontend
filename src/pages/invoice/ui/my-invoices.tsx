import React from "react";
import { History, Loader2, LockKeyhole } from "lucide-react";
import { useTranslation } from "react-i18next";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useAppSelector } from "@/store";
import { useInvoiceHistory } from "../lib/use-invoice-history";
import { HistoryTable } from "./history-table";

export function MyInvoices(): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("paymentLinks");
  const wallet = useAppSelector(selectWalletPublicKey)?.trim();
  const { invoices, isLoading, hasFailed, load } = useInvoiceHistory(wallet);
  if (!wallet) {
    return undefined;
  }
  if (invoices) {
    return (
      <HistoryTable
        key={wallet}
        invoices={invoices}
        accountAddress={wallet}
        refresh={load}
      />
    );
  }
  return (
    <section className="pl-history-access ui-card">
      <span className="pl-lock">
        <History size={21} aria-hidden="true" />
      </span>
      <div>
        <h2>{translate("linksTitle")}</h2>
        <p>{translate("history.unlockHint")}</p>
        {hasFailed ? <p role="alert">{translate("history.failed")}</p> : undefined}
      </div>
      <button
        type="button"
        className="pl-secondary"
        data-testid="history-unlock"
        disabled={isLoading}
        onClick={() => {
          void load();
        }}
      >
        {isLoading ? (
          <Loader2 className="animate-spin" size={17} />
        ) : (
          <LockKeyhole size={16} />
        )}
        {translate("history.unlock")}
      </button>
    </section>
  );
}
