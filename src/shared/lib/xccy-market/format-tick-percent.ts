import { fixedRateFromTick } from "xccy-sdk-ts";
import { apyFromAnnualRate } from "./apy-from-annual-rate";
import { formatFixedRatePercent } from "./format-fixed-rate";

export function formatTickPercent(tick: number): string {
  return formatFixedRatePercent(apyFromAnnualRate(fixedRateFromTick(tick)));
}
