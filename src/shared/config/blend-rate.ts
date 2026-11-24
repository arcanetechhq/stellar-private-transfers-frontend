export function blendRateForEnabledPair(input: {
  annualPercent: string | undefined;
  enabledPairCount: number;
}): string | undefined {
  if (input.enabledPairCount < 1) {
    return undefined;
  }
  const percent = input.annualPercent?.trim() ?? "";
  return percent.length > 0 ? percent : undefined;
}
