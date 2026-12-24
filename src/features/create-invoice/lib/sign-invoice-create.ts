import { StellarWalletsKit } from "@creit-tech/stellar-wallets-kit/sdk";

export async function signInvoiceCreateWithWallet(input: {
  message: string;
  accountAddress: string;
}): Promise<string> {
  const { networkPassphrase } = await StellarWalletsKit.getNetwork();
  const signed = await StellarWalletsKit.signMessage(input.message, {
    address: input.accountAddress,
    networkPassphrase,
  });
  if (
    typeof signed.signedMessage !== "string" ||
    signed.signedMessage.length === 0
  ) {
    throw new Error("The wallet did not return a signature.");
  }
  return signed.signedMessage;
}
