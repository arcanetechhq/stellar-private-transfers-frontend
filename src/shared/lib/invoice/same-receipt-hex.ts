function stripHex(value: string): string {
  return value.trim().replace(/^0x/iu, "").toLowerCase();
}

function asBigInt(value: string): bigint | undefined {
  const trimmed = value.trim();
  try {
    if (/^\d+$/u.test(trimmed)) {
      return BigInt(trimmed);
    }
    const hex = stripHex(trimmed);
    if (/^[\da-f]+$/u.test(hex)) {
      return BigInt(`0x${hex}`);
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export function sameReceiptHex(left: string, right: string): boolean {
  if (stripHex(left) === stripHex(right)) {
    return true;
  }
  const leftValue = asBigInt(left);
  const rightValue = asBigInt(right);
  return (
    leftValue !== undefined &&
    rightValue !== undefined &&
    leftValue === rightValue
  );
}
