const DECIMAL_RADIX = 10n;
export const DUST_BASE_UNITS = 1000n;

export function tokenBaseUnits(input: {
  amount: string;
  decimals: number;
}): bigint | undefined {
  const normalized = input.amount.trim();
  if (!isDecimal(normalized) || input.decimals < 0) {
    return undefined;
  }
  const [wholeRaw, fracRaw = ""] = normalized.split(".");
  const whole = wholeRaw && wholeRaw.length > 0 ? wholeRaw : "0";
  const frac = fracRaw.slice(0, input.decimals).padEnd(input.decimals, "0");
  const scaled = BigInt(whole) * DECIMAL_RADIX ** BigInt(input.decimals);
  if (frac.length === 0) {
    return scaled;
  }
  return scaled + BigInt(frac);
}

export function belowDustFloor(baseUnits: bigint): boolean {
  return baseUnits < DUST_BASE_UNITS;
}

function isDecimal(value: string): boolean {
  return /^\d+(?:\.\d*)?$/u.test(value);
}
