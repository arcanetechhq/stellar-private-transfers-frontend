import { placementMarket } from "@arcanetech/privacy-sdk-xccy";
import { type XccyVenue } from "./xccy-venue";

const WAD_BASE = 10n;
const WAD_EXPONENT = 18n;
const WAD = WAD_BASE ** WAD_EXPONENT;

export type XccyChainReading = {
  feeBuffer: string;
  quote: string;
  termStart: string;
  closingStart: string;
  tick: string;
  venue: XccyVenue;
};

export function vammCompoundToken(value: unknown): string {
  if (!Array.isArray(value) || typeof value[2] !== "string" || value[2].length === 0) {
    throw new Error("xccy market could not be read.");
  }
  return value[2];
}

export function xccyChainBook(input: {
  approved: unknown;
  feeBuffer: unknown;
  poolKey: unknown;
  vammState: unknown;
  tokenListed: boolean;
  marketListed: boolean;
  ledgerTime: bigint;
  venue: XccyVenue;
}): XccyChainReading | undefined {
  const term = poolTerm(input.poolKey);
  if (!term) {
    return undefined;
  }
  const opened = placementMarket({
    feeBuffer: asBigint(input.feeBuffer),
    quote: sqrtPrice(input.vammState),
    termStart: term.termStart,
    closingStart: term.closingStart,
    tokenListed: input.tokenListed,
    marketListed: input.marketListed,
    approved: input.approved === true,
    ledgerTime: input.ledgerTime,
  });
  if (!opened) {
    return undefined;
  }
  return {
    ...opened,
    tick: vammTick(input.vammState),
    venue: input.venue,
  };
}

function poolTerm(
  value: unknown,
): { termStart: bigint; closingStart: bigint } | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  const termStart = wadSeconds(value.term_start_timestamp);
  const closingStart = wadSeconds(value.term_end_timestamp);
  if (termStart === undefined || closingStart === undefined) {
    return undefined;
  }
  return { termStart, closingStart };
}

function wadSeconds(value: unknown): bigint | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!isNumeric(raw)) {
    return undefined;
  }
  return asBigint(raw) / WAD;
}

function sqrtPrice(value: unknown): bigint {
  if (!Array.isArray(value)) {
    throw new TypeError("xccy market could not be read.");
  }
  const price = value[1];
  return asBigint(Array.isArray(price) ? price[0] : price);
}

function vammTick(value: unknown): string {
  if (!Array.isArray(value)) {
    throw new TypeError("xccy market could not be read.");
  }
  return signedInteger(value[0]);
}

function signedInteger(value: unknown): string {
  if (typeof value === "bigint" || (typeof value === "number" && Number.isInteger(value))) {
    return String(value);
  }
  if (typeof value === "string" && integerText(value)) {
    return value;
  }
  throw new Error("xccy market could not be read.");
}

function integerText(value: string): boolean {
  const digits = value.startsWith("-") ? value.slice(1) : value;
  return (
    digits.length > 0 &&
    [...digits].every((character) => character >= "0" && character <= "9")
  );
}

function asBigint(value: unknown): bigint {
  if (isNumeric(value)) {
    return BigInt(value);
  }
  throw new Error("xccy market could not be read.");
}

function isNumeric(value: unknown): value is bigint | number | string {
  return (
    typeof value === "bigint" ||
    typeof value === "number" ||
    typeof value === "string"
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
