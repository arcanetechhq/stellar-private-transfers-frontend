import type { SpendKeyOnboarding } from "@/shared/lib/protocol-relay";

type KytOnboarding = {
  owner: string;
  temp_public_key_x: string;
  temp_public_key_y: string;
};

let pending: KytOnboarding | undefined;

export function currentSpendKeyOnboarding(): KytOnboarding | undefined {
  return pending;
}

export async function runWithSpendKeyOnboarding<T>(
  onboarding: SpendKeyOnboarding | undefined,
  task: () => Promise<T>,
): Promise<T> {
  if (!onboarding) {
    return task();
  }
  const previous = pending;
  pending = {
    owner: onboarding.owner,
    temp_public_key_x: onboarding.publicKeyXHex,
    temp_public_key_y: onboarding.publicKeyYHex,
  };
  try {
    return await task();
  } finally {
    pending = previous;
  }
}
