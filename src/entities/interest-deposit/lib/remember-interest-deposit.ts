import { saveInterestDeposit } from "@arcanetech/privacy-sdk-blend";
import { getPrivacySdkClientOrThrow } from "@/shared/lib/privacy-sdk/transact-context";

export async function rememberInterestDeposit(record: {
  chainIndex: number;
  account: string;
  blendPool: string;
  reserve: string;
}): Promise<void> {
  const client = getPrivacySdkClientOrThrow() as {
    state: { bridge: Parameters<typeof saveInterestDeposit>[0] };
  };
  await saveInterestDeposit(client.state.bridge, record);
}
