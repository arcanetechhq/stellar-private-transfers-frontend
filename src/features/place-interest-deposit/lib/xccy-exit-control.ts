export type XccyExitControl = "hidden" | "inactive" | "ready";

export function xccyExitControl(input: {
  underlying: number;
  exitTime: string | undefined;
  creditedPayout?: string;
  nowSeconds: bigint;
}): XccyExitControl {
  if (input.underlying === 0) {
    return "hidden";
  }
  if (hasCredit(input.creditedPayout)) {
    return "ready";
  }
  if (exitReached(input.exitTime, input.nowSeconds)) {
    return "ready";
  }
  return "inactive";
}

function hasCredit(creditedPayout: string | undefined): boolean {
  return creditedPayout !== undefined && BigInt(creditedPayout) > 0n;
}

function exitReached(exitTime: string | undefined, nowSeconds: bigint): boolean {
  return exitTime !== undefined && BigInt(exitTime) <= nowSeconds;
}
