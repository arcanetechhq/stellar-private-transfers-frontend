import { exitUnixSeconds } from "@/shared/lib/xccy-market/exit-unix-seconds";

export type XccyExitControl = "hidden" | "inactive" | "ready";

export function xccyExitControl(input: {
  underlying: number;
  exitTime: string | undefined;
  creditedPayout?: string;
  nowSeconds: bigint | undefined;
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

export function xccyGroupExitControl(input: {
  positions: ReadonlyArray<{
    underlying: number;
    exitTime?: string;
    creditedPayout?: string;
  }>;
  nowSeconds: bigint | undefined;
}): "inactive" | "ready" {
  for (const position of input.positions) {
    if (positionIsReady(position, input.nowSeconds)) {
      return "ready";
    }
  }
  return "inactive";
}

function positionIsReady(
  position: { underlying: number; exitTime?: string; creditedPayout?: string },
  nowSeconds: bigint | undefined,
): boolean {
  return (
    xccyExitControl({
      underlying: position.underlying,
      exitTime: position.exitTime,
      ...(position.creditedPayout === undefined
        ? {}
        : { creditedPayout: position.creditedPayout }),
      nowSeconds,
    }) === "ready"
  );
}

const ZERO = 0n;

function hasCredit(creditedPayout: string | undefined): boolean {
  return creditedPayout !== undefined && BigInt(creditedPayout) > ZERO;
}

function exitReached(
  exitTime: string | undefined,
  nowSeconds: bigint | undefined,
): boolean {
  const exit = exitUnixSeconds(exitTime);
  return exit !== undefined && nowSeconds !== undefined && exit <= nowSeconds;
}
