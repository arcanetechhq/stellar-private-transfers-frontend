import type { AssetDto } from "@/entities/asset";
import { getPrivacySdkClientOrThrow } from "@/shared/lib/privacy-sdk/transact-context.js";
import { fetchAccountBalances } from "@/shared/stellar/fetch-account-balances";
import { horizonServer } from "@/shared/stellar/horizon-server";

export type RecipientNotice =
  | "recipientWaits"
  | "recipientMissing"
  | "recipientNoTrustline"
  | "recipientIsIssuer";

const BLOCKING: ReadonlySet<RecipientNotice> = new Set([
  "recipientMissing",
  "recipientNoTrustline",
]);

export function blocksPayment(notice: RecipientNotice | undefined): boolean {
  return notice !== undefined && BLOCKING.has(notice);
}

export async function checkPrivateRecipient(
  address: string,
  walletPublicKey: string,
): Promise<RecipientNotice | undefined> {
  const { status } = await getPrivacySdkClientOrThrow().checkRegistrationStatus(
    { address, walletPublicKey },
  );
  return status === "registered" ? undefined : "recipientWaits";
}

function isNotFound(error: unknown): boolean {
  const notFound = 404;
  const { response } = error as { response?: { status?: number } };
  return response?.status === notFound;
}

export async function checkPublicRecipient(
  address: string,
  asset: Partial<Pick<AssetDto, "issuerAddress">>,
): Promise<RecipientNotice | undefined> {
  const issuer = asset.issuerAddress?.trim();
  if (issuer && issuer === address) {
    return "recipientIsIssuer";
  }
  try {
    const balances = await fetchAccountBalances(horizonServer, address);
    const holdsAsset =
      !issuer || balances.some(({ assetIssuer }) => assetIssuer === issuer);
    return holdsAsset ? undefined : "recipientNoTrustline";
  } catch (error) {
    if (isNotFound(error)) {
      return "recipientMissing";
    }
    throw error;
  }
}
