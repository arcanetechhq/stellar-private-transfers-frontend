// NOTE: xccy Soroban SqrtPriceX96 is a u128. This is their tick ceiling, not the Uniswap uint160 max.
const MAX_SQRT_RATIO = 2507794810551837817144115957740n;

export const FIXED_TAKER_SQRT_PRICE_LIMIT = MAX_SQRT_RATIO - 1n;
