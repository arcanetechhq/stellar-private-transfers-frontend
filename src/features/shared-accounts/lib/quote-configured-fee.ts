import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import {
  quoteSharedAccountFee,
  type SharedAccountFeeRequest,
} from "./quote-shared-account-fee";
import { readSharedAccountsOrigins } from "./shared-accounts-config";
import { NO_STROOPS } from "@/shared/lib/stellar/stroops";

export async function quoteConfiguredFee(
  request: SharedAccountFeeRequest,
): Promise<bigint> {
  const fee = await quoteSharedAccountFee(request, {
    apiBaseUrl: getRequiredApiBaseUrl(),
    collector: readSharedAccountsOrigins()?.feeCollector,
  });
  return fee?.amount ?? NO_STROOPS;
}
