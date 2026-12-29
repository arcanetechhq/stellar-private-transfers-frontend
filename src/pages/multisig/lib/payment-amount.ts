import { amountInputToStroops, NO_STROOPS } from "@/shared/lib/stellar/stroops";

const AMOUNT = /^\d{1,12}(?:\.\d{1,7})?$/u;
const GROUPED_AMOUNT = /^[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?$/u;

export function amountOf(input: string): bigint | undefined {
  const text = GROUPED_AMOUNT.test(input) ? input.replaceAll(",", "") : input;
  if (!AMOUNT.test(text)) {
    return undefined;
  }
  const amount = amountInputToStroops(text);
  return amount && amount > NO_STROOPS ? amount : undefined;
}
