export function ledgerCloseSeconds(closeTime: string | number): bigint {
  if (typeof closeTime === "number" && Number.isFinite(closeTime)) {
    return BigInt(Math.trunc(closeTime));
  }
  if (typeof closeTime === "string" && /^\d+$/u.test(closeTime)) {
    return BigInt(closeTime);
  }
  throw new Error("Ledger close time is missing.");
}
