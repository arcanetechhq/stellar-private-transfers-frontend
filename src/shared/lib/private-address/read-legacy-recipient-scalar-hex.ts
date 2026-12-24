const LEGACY_STORAGE_KEY_PREFIX = "stellar-payment-private-address-v1";

function storageKeyForWallet(publicKey: string): string {
  return `${LEGACY_STORAGE_KEY_PREFIX}:${publicKey}`;
}

function recipientScalarHexFromEntry(entry: unknown): string | undefined {
  if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
    return undefined;
  }
  const scalarHex = (entry as Record<string, unknown>).recipientScalarHex;
  return typeof scalarHex === "string" ? scalarHex.trim() || undefined : undefined;
}

export function readLegacyRecipientScalarHex(
  publicKey: string,
  nonce: string,
): string | undefined {
  try {
    const raw = localStorage.getItem(storageKeyForWallet(publicKey.trim()));
    if (!raw) {
      return undefined;
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return undefined;
    }
    const byNonce = (parsed as Record<string, unknown>).byNonce;
    if (typeof byNonce !== "object" || byNonce === null || Array.isArray(byNonce)) {
      return undefined;
    }
    return recipientScalarHexFromEntry(
      (byNonce as Record<string, unknown>)[nonce.trim()],
    );
  } catch {
    return undefined;
  }
}
