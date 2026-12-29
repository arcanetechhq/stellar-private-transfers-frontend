export async function nullifierOnNetwork(input: {
  nullifier: string;
  commitment: string;
  walletPublicKey: string;
  privKeyScalarHex: string | undefined;
  check: (query: {
    nullifier: string;
    commitment: string;
    walletPublicKey: string;
    privKeyScalarHex: string;
  }) => Promise<{ spent: boolean }>;
}): Promise<boolean> {
  const scalar = input.privKeyScalarHex?.trim() ?? "";
  const walletPublicKey = input.walletPublicKey.trim();
  if (!scalar || !walletPublicKey) {
    return false;
  }
  const status = await input.check({
    nullifier: input.nullifier,
    commitment: input.commitment,
    walletPublicKey,
    privKeyScalarHex: scalar,
  });
  return status.spent;
}
