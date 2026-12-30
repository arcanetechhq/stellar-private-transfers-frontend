import {
  ChevronRight,
  FileJson,
  Loader2,
  ShieldCheck,
  ShieldX,
} from "lucide-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { type InvoiceReceiptFile, verifyInvoiceReceipt } from "@/entities/invoice";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";
import {
  type ReceiptFileProblem,
  verifyReceiptFile,
} from "../model/verify-receipt-file";
import { ReceiptSummary } from "./receipt-summary";

type VerifyStatus = "idle" | "checking" | "verified" | ReceiptFileProblem;

export function ReceiptCheck(properties: {
  invoiceId?: string | undefined;
}): React.JSX.Element {
  const [status, setStatus] = useState<VerifyStatus>("idle");
  const [receipt, setReceipt] = useState<InvoiceReceiptFile | undefined>();
  const checking = status === "checking";
  const pickerText = status === "idle" ? "chooseReceipt" : "anotherReceipt";

  async function select(
    event: React.ChangeEvent<HTMLInputElement>,
  ): Promise<void> {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file || checking) {
      return;
    }
    input.value = "";
    setStatus("checking");
    setReceipt(undefined);
    const checked = await verifyReceiptFile({
      file,
      invoiceId: properties.invoiceId,
      verify: (signed) =>
        verifyInvoiceReceipt({
          apiBaseUrl: getRequiredApiBaseUrl(),
          receipt: signed,
        }),
    });
    if ("receipt" in checked) {
      setReceipt(checked.receipt);
      setStatus("verified");
      return;
    }
    setStatus(checked.problem);
  }

  return (
    <>
      <ReceiptPickerFields
        checking={checking}
        pickerText={pickerText}
        onSelect={(event) => {
          void select(event);
        }}
      />
      {receipt ? <ReceiptSummary receipt={receipt} /> : undefined}
      <ReceiptVerifyError status={status} />
    </>
  );
}

export function ReceiptFilePicker(properties: {
  invoiceId?: string | undefined;
  isMerchant?: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { isMerchant } = properties;
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className={isMerchant ? "pl-verify ui-card" : "pl-secondary"}
          data-testid="verify-invoice-receipt"
          aria-label={translate("verifyReceipt")}
        >
          <ShieldCheck size={17} aria-hidden="true" />
          <span>
            {translate("verifyReceipt")}
            {isMerchant ? <small>{translate("receiptLocal")}</small> : undefined}
          </span>
          {isMerchant ? (
            <ChevronRight size={18} aria-hidden="true" />
          ) : undefined}
        </button>
      </DialogTrigger>
      <DialogContent className="pl-dialog">
        <DialogTitle className="pl-dialog-title">
          {translate("verifyReceipt")}
        </DialogTitle>
        <DialogDescription className="pl-dialog-subtitle">
          {translate("receiptIntro")}
        </DialogDescription>
        <ReceiptCheck invoiceId={properties.invoiceId} />
      </DialogContent>
    </Dialog>
  );
}

function ReceiptPickerFields(properties: {
  checking: boolean;
  pickerText: string;
  onSelect: (event: React.ChangeEvent<HTMLInputElement>) => void;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  return (
    <label className="pl-receipt-picker" aria-busy={properties.checking}>
      <input
        type="file"
        accept=".json,application/json"
        data-testid="invoice-receipt-file"
        aria-label={translate(properties.pickerText)}
        onChange={properties.onSelect}
        disabled={properties.checking}
      />
      {properties.checking ? (
        <Loader2 size={22} className="animate-spin" />
      ) : (
        <FileJson size={22} />
      )}
      <span aria-live="polite">
        {translate(
          properties.checking ? "receiptChecking" : properties.pickerText,
        )}
      </span>
      <small>{translate("receiptLimit")}</small>
    </label>
  );
}

function ReceiptVerifyError(properties: {
  status: VerifyStatus;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("paymentLinks");
  if (
    properties.status === "idle" ||
    properties.status === "checking" ||
    properties.status === "verified"
  ) {
    return undefined;
  }
  return (
    <p role="alert" className="pl-receipt-error">
      <ShieldX size={20} aria-hidden="true" />
      {translate(properties.status)}
    </p>
  );
}
