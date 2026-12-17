import { useCallback, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectWalletPublicKey } from "@/entities/wallet";
import {
  selectFinalizedAggregatesForPrivateAddress,
  withZeroAmountPrivateAssetRows,
} from "@/entities/coin";
import { useGetAssetsQuery } from "@/entities/asset";
import { buildPrivateTransferAssets } from "@/entities/asset/lib/private-asset-list";
import { useWalletPrivateAddress } from "@/features/register-private-address";
import { amountInputToStroops } from "@/shared/lib/stellar/stroops.js";
import { ZERO_STROOPS } from "@/shared/lib/privacy-sdk/constants.js";
import { submitConfidentialTransferThunk } from "@/pages/create-transfer/model/confidential-transfer-thunks";
import { fetchPayeeAccountForInvoice } from "../lib/fetch-payee-account";
import type { InvoiceRead } from "@/shared/lib/invoice/invoice-api";
import { invoicePayGate } from "./invoice-pay-gate";
import type { InvoicePayGate } from "./invoice-pay-gate";
import {
  initialInvoicePayLock,
  invoicePayLockOnOutcome,
  invoicePayLockOnPress,
  type InvoicePayLock,
} from "./invoice-pay-lock";
import {
  payInvoiceFromPrivateBalance,
  type OrdinaryTransferSubmit,
  type PayeeAccountLookup,
  type PayInvoiceOutcome,
} from "./pay-invoice-from-private-balance";
import { useQuotedTransferFee } from "./use-quoted-fee-for-invoice";
import { payButtonLabelFor, unlockMessage } from "./invoice-pay-labels";

export type InvoicePayModel = {
  gate: InvoicePayGate;
  feeDisplay: string;
  lock: InvoicePayLock;
  payButtonLabel: string;
  payButtonDisabled: boolean;
  errorMessage: string | undefined;
  onPay: () => Promise<void>;
};

type KnownInvoice = Extract<InvoiceRead, { known: true }>;

type SelectedPayAsset = {
  assetId: string;
  clientContract: string | null;
  decimals: number | null | undefined;
  balanceStroops: bigint;
};

function useSelectedPayAsset(input: {
  senderPrivateAddress: string;
  invoiceAsset: string;
}): SelectedPayAsset | undefined {
  const { data: assetCatalog } = useGetAssetsQuery();
  const aggregates = useAppSelector((state) =>
    selectFinalizedAggregatesForPrivateAddress(
      state,
      input.senderPrivateAddress || undefined,
    ),
  );
  const aggregatesWithZeros = useMemo(
    () => withZeroAmountPrivateAssetRows(aggregates, assetCatalog),
    [aggregates, assetCatalog],
  );
  const privateAssets = useMemo(
    () => buildPrivateTransferAssets(aggregatesWithZeros, assetCatalog),
    [aggregatesWithZeros, assetCatalog],
  );
  return useMemo(() => {
    const matched = privateAssets.find(
      (asset) => (asset.clientContract ?? "") === input.invoiceAsset,
    );
    if (!matched) {
      return;
    }
    return {
      assetId: matched.assetId,
      clientContract: matched.clientContract,
      decimals: matched.decimals,
      balanceStroops:
        amountInputToStroops(matched.balance ?? "0") ?? ZERO_STROOPS,
    };
  }, [privateAssets, input.invoiceAsset]);
}

type SubmitDispatch = ReturnType<typeof useAppDispatch>;

function buildOrdinaryTransferSubmit(input: {
  dispatch: SubmitDispatch;
  ensureWalletPrivateAddress: () => Promise<string>;
  ensureWalletScalar: () => Promise<string>;
}): OrdinaryTransferSubmit {
  return async (arguments_) => {
    const stpl1 = await input.ensureWalletPrivateAddress();
    await input.ensureWalletScalar();
    return input
      .dispatch(
        submitConfidentialTransferThunk({
          senderPrivateAddress: stpl1,
          recipientStellarAddress: arguments_.recipientAccountAddress,
          assetId: arguments_.assetId,
          tokenContractRaw: arguments_.tokenContractRaw,
          amountDisplay: arguments_.amountDisplay,
        }),
      )
      .unwrap();
  };
}

const fetchPayeeAccountLookup: PayeeAccountLookup = ({
  invoiceId,
  payerAccountAddress,
}) =>
  fetchPayeeAccountForInvoice({
    invoiceId,
    payerAccountAddress,
    now: () => new Date(),
  });

function failureMessageFromOutcome(outcome: PayInvoiceOutcome): string | undefined {
  if (
    outcome.kind === "not_built" ||
    outcome.kind === "wallet_rejected" ||
    outcome.kind === "network_rejected"
  ) {
    return unlockMessage(outcome.kind);
  }
  return undefined;
}

function computeGate(input: {
  walletPublicKey: string | undefined;
  hasPrivateAddress: boolean;
  selectedAsset: SelectedPayAsset | undefined;
  amountStroops: bigint;
  feeStroops: bigint | undefined;
}): InvoicePayGate {
  return invoicePayGate({
    walletConnected: Boolean(input.walletPublicKey?.trim()),
    hasPrivateAddress: input.hasPrivateAddress,
    assetKnown: Boolean(input.selectedAsset),
    privateBalanceStroops: input.selectedAsset?.balanceStroops ?? ZERO_STROOPS,
    amountStroops: input.amountStroops,
    feeStroops: input.feeStroops,
  });
}

function useInvoicePayState() {
  const [lock, setLock] = useState<InvoicePayLock>(initialInvoicePayLock());
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  return { lock, setLock, errorMessage, setErrorMessage };
}

async function runAttempt(context: {
  gate: InvoicePayGate;
  invoiceId: string;
  payerAccountAddress: string;
  selectedAsset: SelectedPayAsset | undefined;
  amount: string;
  submitOrdinaryTransfer: OrdinaryTransferSubmit;
}): Promise<PayInvoiceOutcome> {
  return payInvoiceFromPrivateBalance({
    gate: context.gate,
    invoiceId: context.invoiceId,
    payerAccountAddress: context.payerAccountAddress,
    assetId: context.selectedAsset?.assetId ?? "",
    assetTokenContract: context.selectedAsset?.clientContract ?? "",
    amountDisplay: Number.parseFloat(context.amount),
    fetchPayeeAccount: fetchPayeeAccountLookup,
    submitOrdinaryTransfer: context.submitOrdinaryTransfer,
  });
}

export function useInvoicePay(input: {
  invoiceId: string;
  invoice: KnownInvoice;
}): InvoicePayModel {
  const dispatch = useAppDispatch();
  const walletPublicKey = useAppSelector(selectWalletPublicKey);
  const wallet = useWalletPrivateAddress();

  const selectedAsset = useSelectedPayAsset({
    senderPrivateAddress: wallet.privateAddressStpl1,
    invoiceAsset: input.invoice.asset,
  });

  const amountStroops =
    amountInputToStroops(input.invoice.amount) ?? ZERO_STROOPS;

  const { feeStroops, feeDisplay } = useQuotedTransferFee({
    amount: input.invoice.amount,
    feeAsset: selectedAsset?.clientContract,
    decimals: selectedAsset?.decimals,
    ticker: selectedAsset?.assetId?.toUpperCase() ?? "",
  });

  const gate = computeGate({
    walletPublicKey,
    hasPrivateAddress:
      wallet.registryStatus === "active" &&
      Boolean(wallet.privateAddressStpl1),
    selectedAsset,
    amountStroops,
    feeStroops,
  });

  const { lock, setLock, errorMessage, setErrorMessage } = useInvoicePayState();

  const submitOrdinaryTransfer = useMemo(
    () =>
      buildOrdinaryTransferSubmit({
        dispatch,
        ensureWalletPrivateAddress: wallet.ensureWalletPrivateAddress,
        ensureWalletScalar: wallet.ensureWalletScalar,
      }),
    [dispatch, wallet.ensureWalletPrivateAddress, wallet.ensureWalletScalar],
  );

  const onPay = useCallback(async () => {
    if (lock === "locked" || !gate.canPay) {
      return;
    }
    setErrorMessage(undefined);
    setLock(invoicePayLockOnPress());
    const outcome = await runAttempt({
      gate,
      invoiceId: input.invoiceId,
      payerAccountAddress: walletPublicKey?.trim() ?? "",
      selectedAsset,
      amount: input.invoice.amount,
      submitOrdinaryTransfer,
    });
    setLock((current) => invoicePayLockOnOutcome(current, outcome));
    setErrorMessage(failureMessageFromOutcome(outcome));
  }, [
    lock,
    gate,
    input.invoiceId,
    input.invoice.amount,
    walletPublicKey,
    selectedAsset,
    submitOrdinaryTransfer,
    setLock,
    setErrorMessage,
  ]);

  return {
    gate,
    feeDisplay,
    lock,
    payButtonLabel: payButtonLabelFor(gate, lock),
    payButtonDisabled: lock === "locked" || !gate.canPay,
    errorMessage,
    onPay,
  };
}
