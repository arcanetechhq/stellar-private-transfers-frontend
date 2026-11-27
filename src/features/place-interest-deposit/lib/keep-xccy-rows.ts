import type { SavedInterestDeposit } from "@/entities/interest-deposit";

export function keepXccyRows(input: {
  saved: SavedInterestDeposit[];
  scanned: SavedInterestDeposit[];
}): SavedInterestDeposit[] {
  const scannedAccounts = new Set(input.scanned.map((row) => row.account));
  const kept = input.saved.filter(
    (item) => item.protocolId === "xccy" && !scannedAccounts.has(item.account),
  );
  return [...input.scanned, ...kept];
}
