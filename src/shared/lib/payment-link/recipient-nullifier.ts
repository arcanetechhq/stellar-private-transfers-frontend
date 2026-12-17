type BuiltOutputRecord = {
  coinNote?: { nullifier?: string };
};

export function recipientNullifierFromOutputRecords(
  outputRecords: readonly BuiltOutputRecord[],
): string | undefined {
  const nullifier = outputRecords[0]?.coinNote?.nullifier?.trim() ?? "";
  return nullifier.length > 0 ? nullifier : undefined;
}
