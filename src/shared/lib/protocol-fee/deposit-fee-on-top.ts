const RATE = /^(\d*)(?:\.(\d*))?$/u;
const TEN = 10n;
const ZERO = 0n;
const ONE = 1n;

function readRate(feeRate: string): { numerator: bigint; denominator: bigint } {
  const [, whole = "", fraction = ""] = RATE.exec(feeRate.trim()) ?? [];
  const digits = whole + fraction;
  if (!digits) {
    throw new Error("Fee Quote Fee Rate must be a decimal number.");
  }
  return {
    numerator: BigInt(digits),
    denominator: TEN ** BigInt(fraction.length),
  };
}

// NOTE: The pool takes the deposit fee out of the deposit, rounded up. This is the smallest fee that has to be added so that the recipient still gets the whole amount.
export function depositFeeOnTop(input: {
  amountMinor: bigint;
  feeRate: string;
}): bigint {
  const { amountMinor } = input;
  const { numerator, denominator } = readRate(input.feeRate);
  const kept = denominator - numerator;
  if (kept <= ZERO) {
    throw new Error("The Fee Rate leaves nothing for the recipient.");
  }
  if (amountMinor <= ZERO) {
    return ZERO;
  }
  const deposit = (amountMinor * denominator + kept - ONE) / kept;
  return deposit - amountMinor;
}
