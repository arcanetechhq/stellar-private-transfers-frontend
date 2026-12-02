import type { SpendKeyOnboarding } from "@/shared/lib/protocol-relay";
import { spendScalarPublicPoint } from "./spend-scalar-change-address.js";

export type ResolvedSpendAddress = {
  privateAddress: string;
  onboarding?: SpendKeyOnboarding;
};

export async function resolveSpendAddress(input: {
  owner: string;
  spendScalarHex: string | undefined;
  fallbackPrivateAddress: string;
}): Promise<ResolvedSpendAddress> {
  const scalar = input.spendScalarHex?.trim();
  if (!scalar) {
    return { privateAddress: input.fallbackPrivateAddress.trim() };
  }
  const point = await spendScalarPublicPoint(scalar);
  return {
    privateAddress: point.address,
    onboarding: {
      owner: input.owner.trim(),
      publicKeyXHex: point.x,
      publicKeyYHex: point.y,
    },
  };
}
