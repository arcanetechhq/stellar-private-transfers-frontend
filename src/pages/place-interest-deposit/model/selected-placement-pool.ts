import type { BlendPair } from "@/shared/config/blend-placement";

export function selectedPlacementPool(
  pairs: BlendPair[],
  chosenPool?: string,
): BlendPair | undefined {
  if (pairs.length === 1) {
    return pairs[0];
  }
  if (!chosenPool) {
    return undefined;
  }
  return pairs.find((pair) => pair.blendPool === chosenPool);
}
