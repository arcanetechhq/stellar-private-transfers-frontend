import { Loader2, X } from "lucide-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { signInvoiceMessage } from "@/entities/invoice";
import { selectWalletPublicKey } from "@/entities/wallet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/ui/dialog";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import { useAppSelector } from "@/store";
import { cancelInvoice, type CancelResult } from "../model/cancel-invoice";

type CancelProperties = {
  invoiceId: string;
  payeeAccountAddress: string;
  refresh: () => Promise<void>;
};

function ConfirmDialog(
  properties: CancelProperties & { close: () => void },
): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { invoiceId, payeeAccountAddress, refresh, close } = properties;
  const [isCancelling, setIsCancelling] = useState(false);
  const [result, setResult] = useState<CancelResult | undefined>();

  async function confirm(): Promise<void> {
    setResult(undefined);
    setIsCancelling(true);
    const next = await cancelInvoice(
      {
        apiBaseUrl: getRequiredApiBaseUrl(),
        accountAddress: payeeAccountAddress,
        now: () => new Date(),
        sign: (message) =>
          signInvoiceMessage({ message, accountAddress: payeeAccountAddress }),
      },
      invoiceId,
    );
    setResult(next);
    setIsCancelling(false);
    await refresh();
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isCancelling) {
          close();
        }
      }}
    >
      <DialogContent className="pl-dialog" data-wallet-host="">
        <DialogTitle className="pl-dialog-title">
          <span>{translate("cancel.title")}</span>
        </DialogTitle>
        <DialogDescription className="pl-dialog-subtitle">
          {translate("cancel.notice")}
        </DialogDescription>
        {result && result !== "cancelled" ? (
          <p className="send-money-error" role="alert">
            {translate(`cancel.${result}`)}
          </p>
        ) : undefined}
        <button
          type="button"
          className="pl-primary"
          data-testid="invoice-cancel-confirm"
          disabled={isCancelling || result === "cancelled"}
          onClick={() => {
            void confirm();
          }}
        >
          {isCancelling ? (
            <Loader2 className="animate-spin" size={18} />
          ) : undefined}
          {translate("cancel.action")}
        </button>
        <button
          type="button"
          className="pl-secondary"
          disabled={isCancelling}
          onClick={close}
        >
          {translate("cancel.keep")}
        </button>
      </DialogContent>
    </Dialog>
  );
}

export function CancelInvoice(
  properties: CancelProperties & { compact?: boolean },
): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("paymentLinks");
  const walletPublicKey = useAppSelector(selectWalletPublicKey)?.trim();
  const [isAsking, setIsAsking] = useState(false);
  if (walletPublicKey !== properties.payeeAccountAddress) {
    return undefined;
  }
  return (
    <>
      <button
        type="button"
        className={properties.compact ? "pl-icon" : "pl-secondary"}
        data-testid="invoice-cancel"
        title={properties.compact ? translate("cancel.action") : undefined}
        aria-label={translate("cancel.action")}
        onClick={() => {
          setIsAsking(true);
        }}
      >
        {properties.compact ? <X size={17} /> : translate("cancel.action")}
      </button>
      {isAsking ? (
        <ConfirmDialog
          {...properties}
          close={() => {
            setIsAsking(false);
          }}
        />
      ) : undefined}
    </>
  );
}
