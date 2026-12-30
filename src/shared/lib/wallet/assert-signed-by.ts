import { WalletAccountMismatchError } from "./wallet-account-mismatch-error";

export function assertSignedBy(
  expectedAddress: string | undefined,
  signerAddress: string | undefined,
): void {
  const expected = expectedAddress?.trim();
  const signer = signerAddress?.trim();
  if (expected && signer && signer !== expected) {
    throw new WalletAccountMismatchError({
      expectedAddress: expected,
      activeAddress: signer,
    });
  }
}
