type SignatureState = "none" | "asked" | "signed";

let latestSignature: SignatureState = "none";

export function forgetWalletSignature(): void {
  latestSignature = "none";
}

export function hasWalletSigned(): boolean {
  return latestSignature === "signed";
}

export async function withWalletSignature<T>(
  sign: () => Promise<T>,
): Promise<T> {
  latestSignature = "asked";
  const signed = await sign();
  latestSignature = "signed";
  return signed;
}
