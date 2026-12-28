import { stroopsToDisplayAmount } from "@/shared/lib/stellar/stroops";

export type PortfolioRow = {
  asset: string;
  total: bigint;
  available: bigint;
  inRequests: bigint;
};

export type PortfolioView = {
  values: Record<"total" | "available" | "inRequests", string>;
  asset: string | undefined;
};

const KEYS = ["total", "available", "inRequests"] as const;

const inDollars = (value: number): string =>
  value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export function dollarPortfolio(
  rows: readonly PortfolioRow[],
  priceOf: (asset: string) => number,
): PortfolioView {
  const entries = KEYS.map((key) => {
    let sum = 0;
    for (const row of rows) {
      sum += stroopsToDisplayAmount(row[key]) * priceOf(row.asset);
    }
    return [key, inDollars(sum)] as const;
  });
  return {
    values: Object.fromEntries(entries) as PortfolioView["values"],
    asset: undefined,
  };
}
