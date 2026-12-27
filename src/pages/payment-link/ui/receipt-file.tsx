import { FileJson, Loader2, ShieldCheck, ShieldX } from "lucide-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { verifyInvoiceReceiptFile } from "@/shared/lib/invoice/verify-invoice-receipt";
import type { InvoiceReceiptJson } from "@/shared/lib/invoice/invoice-receipt-json";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";

type VerifyStatus = "idle" | "checking" | "receiptInvalid" | "receiptTooLarge";

export function ReceiptFilePicker(properties: {
  paymentLinkId: string;
  onVerified: (receipt: InvoiceReceiptJson) => void;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const [status, setStatus] = useState<VerifyStatus>("idle");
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
    try {
      const verified = await verifyInvoiceReceiptFile({
        file,
        paymentLinkId: properties.paymentLinkId,
      });
      properties.onVerified(verified.receipt);
    } catch (error) {
      const code = error instanceof Error ? error.message : "receiptInvalid";
      setStatus(
        code === "receiptTooLarge" ? "receiptTooLarge" : "receiptInvalid",
      );
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="pl-secondary"
          data-testid="verify-invoice-receipt"
          aria-label={translate("verifyReceipt")}
        >
          <ShieldCheck size={17} aria-hidden="true" />
          {translate("verifyReceipt")}
        </button>
      </DialogTrigger>
      <DialogContent className="pl-dialog">
        <DialogTitle className="pl-dialog-title">
          {translate("verifyReceipt")}
        </DialogTitle>
        <DialogDescription className="pl-dialog-subtitle">
          {translate("receiptIntro")}
        </DialogDescription>
        <ReceiptPickerFields
          checking={checking}
          pickerText={pickerText}
          onSelect={(event) => {
            void select(event);
          }}
        />
        <ReceiptVerifyError status={status} />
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
    properties.status !== "receiptInvalid" &&
    properties.status !== "receiptTooLarge"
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
