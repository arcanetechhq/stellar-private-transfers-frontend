import { StellarWalletsKit } from "@creit-tech/stellar-wallets-kit/sdk";

export async function signPaymentLinkProof(input: {
  message: string;
  accountAddress: string;
}): Promise<string> {
  const { networkPassphrase } = await StellarWalletsKit.getNetwork();
  const signed = await StellarWalletsKit.signMessage(input.message, {
    address: input.accountAddress,
    networkPassphrase,
  });
  const signature = signed.signedMessage?.trim() ?? "";
  if (!signature) {
    throw new Error("Unknown link");
  }
  return signature;
}
