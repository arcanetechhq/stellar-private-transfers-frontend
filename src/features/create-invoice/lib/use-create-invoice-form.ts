import { useState } from "react";
import { useAppSelector } from "@/store";
import { selectWalletPublicKey } from "@/entities/wallet";
import { i18n } from "@/shared/config/i18n-instance";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import {
  createInvoiceFlow,
  CreateInvoiceError,
  type CreateInvoiceResult,
} from "./create-invoice-flow";
import { signInvoiceCreateWithWallet } from "./sign-invoice-create";

type FormState = {
  asset: string;
  amount: string;
  description: string;
};

const EMPTY: FormState = { asset: "", amount: "", description: "" };

function errorMessage(error: unknown): string {
  if (error instanceof CreateInvoiceError) {
    switch (error.reason) {
      case "not-connected": {
        return i18n.t("connectToCreate", { ns: "invoice" });
      }
      case "missing-asset": {
        return "Choose an asset.";
      }
      case "non-positive-amount": {
        return "Enter a positive amount.";
      }
      case "server-refused": {
        return "The invoice was not created. Try again.";
      }
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "The invoice was not created. Try again.";
}

export function useCreateInvoiceForm() {
  const accountAddress = useAppSelector(selectWalletPublicKey);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [result, setResult] = useState<CreateInvoiceResult | undefined>();

  const connected = Boolean(accountAddress);
  const canSubmit =
    connected &&
    !submitting &&
    form.asset.trim().length > 0 &&
    form.amount.trim().length > 0 &&
    result === undefined;

  const setAsset = (asset: string) => setForm((current) => ({ ...current, asset }));
  const setAmount = (amount: string) =>
    setForm((current) => ({ ...current, amount }));
  const setDescription = (description: string) =>
    setForm((current) => ({ ...current, description }));

  const submit = async (): Promise<void> => {
    if (submitting || result !== undefined) {
      return;
    }
    setError(undefined);
    setSubmitting(true);
    try {
      const created = await createInvoiceFlow({
        accountAddress,
        draft: form,
        now: () => new Date(),
        apiBaseUrl: getRequiredApiBaseUrl(),
        appOrigin: globalThis.location.origin,
        sign: signInvoiceCreateWithWallet,
      });
      setResult(created);
    } catch (error_) {
      setError(errorMessage(error_));
    } finally {
      setSubmitting(false);
    }
  };

  return {
    accountAddress,
    connected,
    form,
    setAsset,
    setAmount,
    setDescription,
    submit,
    submitting,
    canSubmit,
    error,
    result,
  };
}
