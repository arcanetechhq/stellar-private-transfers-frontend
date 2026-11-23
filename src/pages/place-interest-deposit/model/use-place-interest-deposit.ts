import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { useGetAssetsQuery } from "@/entities/asset";
import { useAppSelector } from "@/store";
import {
  selectFinalizedAggregatesForPrivateAddress,
  selectFirstPrivateAddressWithFinalizedCoins,
} from "@/entities/coin";
import {
  selectDefaultNonce,
  selectPrivateAddressByNonce,
} from "@/entities/private-address";
import {
  blendAnnualPercent,
  blendPairsForAsset,
} from "@/shared/config/blend-placement";
import { useRequiredFeeDisplay } from "@/shared/lib/protocol-fee/use-required-fee-display";
import { STELLAR_DEFAULT_ISSUED_ASSET_DECIMALS } from "@/shared/lib/stellar/format-stellar-raw-amount";

const DISPLAY_SCALE = STELLAR_DEFAULT_ISSUED_ASSET_DECIMALS;

export type PlacedInterestDeposit = {
  underlying: string;
};

export function usePlaceInterestDeposit() {
  const [parameters] = useSearchParams();
  const assetId = parameters.get("assetId") ?? "";
  const pairs = blendPairsForAsset(assetId);
  const selectedPool = pairs.length === 1 ? pairs[0] : undefined;
  const { data: assets } = useGetAssetsQuery();
  const asset = assets?.find((item) => item.assetId === assetId);
  const balance = usePrivateBalance(assetId);
  const [amount, setAmount] = useState("");
  const [deposit, setDeposit] = useState<PlacedInterestDeposit | undefined>();
  const instructed = deposit?.underlying ?? amount;
  const fee = useRequiredFeeDisplay({
    kind: "withdraw",
    amount: instructed,
    feeAsset: asset?.clientContract,
    decimals: asset?.decimals,
    ticker: assetId.toUpperCase(),
  });
  const remaining = useMemo(
    () =>
      subtractDebit({
        balance,
        amount: instructed,
        fee: feeAmount(fee),
      }),
    [balance, instructed, fee],
  );

  function place() {
    const trimmed = amount.trim();
    if (!trimmed || deposit) {
      return;
    }
    setDeposit({ underlying: trimmed });
  }

  return {
    assetId,
    percent: blendAnnualPercent(assetId) ?? "",
    venue: "Blend" as const,
    selectedPool,
    amount,
    setAmount,
    fee,
    balance,
    remaining,
    deposit,
    place,
  };
}

function usePrivateBalance(assetId: string): string {
  const defaultNonce = useAppSelector(selectDefaultNonce);
  const selected = useAppSelector(
    (state) =>
      selectPrivateAddressByNonce(defaultNonce ?? "")(state)?.privateAddress,
  );
  const fallback = useAppSelector(selectFirstPrivateAddressWithFinalizedCoins);
  const selectedRows = useAppSelector((state) =>
    selectFinalizedAggregatesForPrivateAddress(state, selected?.trim()),
  );
  const fallbackRows = useAppSelector((state) =>
    selectFinalizedAggregatesForPrivateAddress(state, fallback),
  );
  const rows = selectedRows.length > 0 ? selectedRows : fallbackRows;
  const row = rows.find((item) => item.assetId === assetId);
  return row ? String(row.totalAmountDisplay) : "0";
}

function feeAmount(display: string): string {
  const match = /^-?\d+(?:\.\d+)?/.exec(display.trim());
  return match?.[0] ?? "0";
}

function subtractDebit(input: {
  balance: string;
  amount: string;
  fee: string;
}): string | undefined {
  const current = toMinor(input.balance);
  const placed = toMinor(input.amount);
  const feeMinor = toMinor(input.fee);
  if (current === undefined || placed === undefined || feeMinor === undefined) {
    return undefined;
  }
  return fromMinor(current - placed - feeMinor);
}

function toMinor(value: string): bigint | undefined {
  const parts = value.trim().split(".");
  const whole = parts[0];
  const fraction = parts[1] ?? "";
  if (
    parts.length > 2 ||
    whole === undefined ||
    !isDigits(whole) ||
    whole.length === 0 ||
    !isDigits(fraction)
  ) {
    return undefined;
  }
  const padded = fraction.padEnd(DISPLAY_SCALE, "0").slice(0, DISPLAY_SCALE);
  return BigInt(`${whole}${padded}`);
}

function isDigits(value: string): boolean {
  return [...value].every((character) => character >= "0" && character <= "9");
}

function fromMinor(value: bigint): string {
  const text = value.toString();
  const negative = text.startsWith("-");
  const absolute = (negative ? text.slice(1) : text).padStart(DISPLAY_SCALE + 1, "0");
  const whole = absolute.slice(0, -DISPLAY_SCALE);
  const fraction = trimTrailingZeros(absolute.slice(-DISPLAY_SCALE));
  const rendered = fraction.length > 0 ? `${whole}.${fraction}` : whole;
  return negative ? `-${rendered}` : rendered;
}

function trimTrailingZeros(value: string): string {
  let end = value.length;
  while (end > 0 && value.at(end - 1) === "0") {
    end -= 1;
  }
  return value.slice(0, end);
}
