import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { useAppSelector } from "@/store";
import { selectWalletPublicKey } from "@/entities/wallet";
import {
  useAssetsWithTrustlines,
  useGetAssetsQuery,
  type AssetWithTrustline,
} from "@/entities/asset";
import { i18n } from "@/shared/config/i18n-instance";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import {
  historyKeyFor,
  invoiceCreatedPath,
  rememberInvoiceKey,
  sealOwnerKey,
} from "@/entities/invoice";
import { createInvoiceFlow, CreateInvoiceError } from "./create-invoice-flow";
import { signInvoiceCreateWithWallet } from "./sign-invoice-create";

type FormState = {
  asset: string;
  amount: string;
  description: string;
  addressReveal: boolean;
  expiresInDays: number;
};

const DEFAULT_EXPIRES_IN_DAYS = 7;

const EMPTY: FormState = {
  asset: "",
  amount: "",
  description: "",
  addressReveal: true,
  expiresInDays: DEFAULT_EXPIRES_IN_DAYS,
};

function invoiceAssets(assets: AssetWithTrustline[]): AssetWithTrustline[] {
  return assets.filter((asset) => Boolean(asset.clientContract?.trim()));
}

function errorMessage(error: unknown): string {
  if (error instanceof CreateInvoiceError) {
    switch (error.reason) {
      case "not-connected": {
        return i18n.t("connectToCreate", { ns: "invoice" });
      }
      case "missing-asset": {
        return i18n.t("chooseAsset", { ns: "invoice" });
      }
      case "non-positive-amount": {
        return i18n.t("positiveAmount", { ns: "invoice" });
      }
      case "server-refused": {
        return i18n.t("createFailed", { ns: "invoice" });
      }
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return i18n.t("createFailed", { ns: "invoice" });
}

async function createFromForm(
  accountAddress: string | undefined,
  draft: FormState,
): Promise<string> {
  const { invoiceId, key } = await createInvoiceFlow({
    accountAddress,
    draft,
    now: () => new Date(),
    apiBaseUrl: getRequiredApiBaseUrl(),
    appOrigin: globalThis.location.origin,
    sign: signInvoiceCreateWithWallet,
    sealKey: async ({ accountAddress: owner, key, amountHash }) =>
      sealOwnerKey({
        historyKey: await historyKeyFor(owner),
        key,
        amountHash,
      }),
  });
  rememberInvoiceKey(invoiceId, key);
  return invoiceId;
}

export function useCreateInvoiceForm() {
  const navigate = useNavigate();
  const accountAddress = useAppSelector(selectWalletPublicKey);
  const { assets, isLoading: isLoadingAssets } =
    useAssetsWithTrustlines(accountAddress);
  const { refetch: refetchAssets } = useGetAssetsQuery();
  const selectableAssets = useMemo(() => invoiceAssets(assets), [assets]);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    if (form.asset.trim().length > 0) {
      return;
    }
    const firstContract = selectableAssets[0]?.clientContract?.trim() ?? "";
    if (!firstContract) {
      return;
    }
    setForm((current) =>
      current.asset.trim().length > 0
        ? current
        : { ...current, asset: firstContract },
    );
  }, [form.asset, selectableAssets]);

  const selectedAsset = selectableAssets.find(
    (asset) => (asset.clientContract ?? "") === form.asset,
  );
  const connected = Boolean(accountAddress);
  const canSubmit =
    connected &&
    !submitting &&
    form.asset.trim().length > 0 &&
    form.amount.trim().length > 0;

  const setAsset = (asset: string) =>
    setForm((current) => ({ ...current, asset }));
  const setAmount = (amount: string) =>
    setForm((current) => ({ ...current, amount }));
  const setDescription = (description: string) =>
    setForm((current) => ({ ...current, description }));
  const setAddressReveal = (addressReveal: boolean) =>
    setForm((current) => ({ ...current, addressReveal }));
  const setExpiresInDays = (expiresInDays: number) =>
    setForm((current) => ({ ...current, expiresInDays }));

  const submit = async (): Promise<void> => {
    if (submitting) {
      return;
    }
    setError(undefined);
    setSubmitting(true);
    try {
      const invoiceId = await createFromForm(accountAddress, form);
      void navigate(invoiceCreatedPath(invoiceId));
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
    assets: selectableAssets,
    isLoadingAssets,
    refetchAssets,
    selectedAsset,
    setAsset,
    setAmount,
    setDescription,
    setAddressReveal,
    setExpiresInDays,
    submit,
    submitting,
    canSubmit,
    error,
  };
}
