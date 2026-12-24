import { catalogAssetIdentity, type AssetDto } from "@/entities/asset";
import { shortenPrivateAddressForDisplay } from "@/shared/lib/private-address/shorten-private-address-for-display";

export type TransferSuccessFlow = "deposit" | "transfer" | "withdrawal";

export interface TransferSuccessLocationState {
  amount?: number;
  assetId?: string;
  poolContract?: string;
  txId?: unknown;
  coinDeliveryWarning?: string;
  flow?: TransferSuccessFlow;
}

export interface TransferSuccessViewModel {
  flow: TransferSuccessFlow;
  txId: string;
  ticker: string;
  assetName: string;
  logoUrl: string | undefined;
  amountDisplay: string;
  amountWithTicker: string;
  formattedTime: string;
  transactionIdShort: string;
  fullTransactionId: string;
  showActions: boolean;
}

export interface BuildTransferSuccessViewInput {
  state: TransferSuccessLocationState | undefined;
  routeId: string | undefined;
  assetMatch: AssetDto | undefined;
  fallbackTransactionLabel: string;
  language: string;
}

function amountFromState(
  state: TransferSuccessLocationState | undefined,
): number | undefined {
  if (typeof state?.amount !== "number") {
    return undefined;
  }
  return Number.isFinite(state.amount) ? state.amount : undefined;
}

function formatAmountDisplay(amount: number | undefined): string {
  if (amount === undefined) {
    return "—";
  }
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 7,
  });
}

function formatAmountWithTicker(input: {
  amount: number | undefined;
  amountDisplay: string;
  ticker: string;
}): string {
  if (input.amount === undefined) {
    return "—";
  }
  return `${input.amountDisplay} ${input.ticker}`.trim();
}

function resolveFlow(
  stateFlow: TransferSuccessFlow | undefined,
): TransferSuccessFlow {
  if (
    stateFlow === "deposit" ||
    stateFlow === "transfer" ||
    stateFlow === "withdrawal"
  ) {
    return stateFlow;
  }
  return "transfer";
}

function resolveIdentity(input: {
  stateAssetId: string | undefined;
  assetMatch: AssetDto | undefined;
}): { ticker: string; name: string } {
  const identifier = input.stateAssetId ?? input.assetMatch?.assetId ?? "";
  const identity = catalogAssetIdentity({
    asset: input.assetMatch,
    identifier,
  });
  return {
    ticker: identity.ticker || "—",
    name: identity.name || "—",
  };
}

function readTrimmedString(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed || undefined;
}

function readReceiptOperationId(value: unknown): string | undefined {
  if (typeof value !== "object" || value === null) {
    return undefined;
  }
  if (!Object.hasOwn(value, "operationId")) {
    return undefined;
  }
  return readTrimmedString((value as { operationId?: unknown }).operationId);
}

function resolveTransactionId(stateTxId: unknown, routeId: string | undefined): string {
  return (
    readTrimmedString(stateTxId) ??
    readReceiptOperationId(stateTxId) ??
    readTrimmedString(routeId) ??
    ""
  );
}

export function buildTransferSuccessViewModel(
  input: BuildTransferSuccessViewInput,
): TransferSuccessViewModel {
  const txId = resolveTransactionId(input.state?.txId, input.routeId);
  const identity = resolveIdentity({
    stateAssetId: input.state?.assetId,
    assetMatch: input.assetMatch,
  });
  const ticker = identity.ticker;
  const logoUrl = input.assetMatch?.logoUrl;
  const amount = amountFromState(input.state);
  const amountDisplay = formatAmountDisplay(amount);
  const amountWithTicker = formatAmountWithTicker({
    amount,
    amountDisplay,
    ticker,
  });
  const flow = resolveFlow(input.state?.flow);

  const formattedTime = new Date().toLocaleString(input.language, {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const transactionIdShort =
    txId.length > 0 ? shortenPrivateAddressForDisplay(txId) : "—";

  return {
    flow,
    txId,
    ticker,
    assetName: identity.name,
    logoUrl,
    amountDisplay,
    amountWithTicker,
    formattedTime,
    transactionIdShort,
    fullTransactionId: txId || input.fallbackTransactionLabel,
    showActions: Boolean(txId),
  };
}
