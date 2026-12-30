import { getPrivacySdkClientOrThrow } from "@/shared/lib/privacy-sdk/transact-context.js";

export async function resolvePayeeDepositTarget(input: {
  payeeAccountAddress: string;
  payerAccountAddress: string;
}): Promise<{
  payeePrivateAddress: string;
  escrowNonce?: string;
}> {
  const privacyClient = getPrivacySdkClientOrThrow();
  const resolved = await privacyClient.resolveTransferRecipient({
    recipientStellarAddress: input.payeeAccountAddress.trim(),
    walletPublicKey: input.payerAccountAddress.trim(),
  });
  const escrowNonce = resolved.escrowSend?.nonceDecimal.trim() ?? "";
  return {
    payeePrivateAddress: resolved.recipientPrivateAddressStpl1,
    ...(escrowNonce ? { escrowNonce } : {}),
  };
}
