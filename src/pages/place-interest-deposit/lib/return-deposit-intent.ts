import { DEPOSIT_DISCLOSURE } from "@/shared/lib/privacy-sdk/operation-adapters";

export const PUBLIC_WITHDRAWAL_FEE_SCHEDULE = "public-withdrawal";

export function returnDepositIntent(input: {
  adapterContractId: string;
  privateAddress: string;
  assetId: string;
  amountStroops: bigint;
}) {
  return {
    from: input.adapterContractId,
    to: input.privateAddress,
    asset: input.assetId,
    amount: input.amountStroops,
    disclosure: DEPOSIT_DISCLOSURE,
    feeSchedule: PUBLIC_WITHDRAWAL_FEE_SCHEDULE,
  };
}
