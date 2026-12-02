const WAD_BASE = 10n;
const WAD_EXPONENT = 18n;
const UNIX_EXPONENT = 12n;
const WAD = WAD_BASE ** WAD_EXPONENT;
const PLAIN_UNIX_LIMIT = WAD_BASE ** UNIX_EXPONENT;

export function exitUnixSeconds(exitTime: string | undefined): bigint | undefined {
  const trimmed = exitTime?.trim() ?? "";
  if (!digitsOnly(trimmed)) {
    return undefined;
  }
  const raw = BigInt(trimmed);
  return raw > PLAIN_UNIX_LIMIT ? raw / WAD : raw;
}

function digitsOnly(value: string): boolean {
  return (
    value.length > 0 &&
    [...value].every((character) => character >= "0" && character <= "9")
  );
}
