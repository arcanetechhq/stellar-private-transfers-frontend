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

export function displayFromBaseUnits(input: {
  baseUnits: bigint;
  decimals: number;
}): string {
  if (input.decimals < 0) {
    throw new Error("Token decimals are invalid.");
  }
  const scale = DECIMAL_RADIX ** BigInt(input.decimals);
  const whole = input.baseUnits / scale;
  const fraction = input.baseUnits % scale;
  if (fraction === 0n) {
    return whole.toString();
  }
  const digits = fraction.toString().padStart(input.decimals, "0").replace(/0+$/u, "");
  return `${whole.toString()}.${digits}`;
}

function isDecimal(value: string): boolean {
  return /^\d+(?:\.\d*)?$/u.test(value);
}
