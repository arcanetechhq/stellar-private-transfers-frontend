export async function signInvoiceMessage(input: {
  message: string;
  accountAddress: string;
}): Promise<string> {
  const { StellarWalletsKit } = await import(
    "@creit-tech/stellar-wallets-kit/sdk"
  );
  const { networkPassphrase } = await StellarWalletsKit.getNetwork();
  const signed = await StellarWalletsKit.signMessage(input.message, {
    address: input.accountAddress,
    networkPassphrase,
  });
  const signature = signed.signedMessage?.trim() ?? "";
  if (!signature) {
    throw new Error("The wallet did not return a signature.");
  }
  return signature;
}
