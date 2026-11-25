import type { BlendPair } from "@/shared/config/blend-placement";

export function selectedPlacementPool(
  pairs: BlendPair[],
  chosenPool?: string,
): BlendPair | undefined {
  if (chosenPool) {
    return pairs.find((pair) => pair.blendPool === chosenPool) ?? pairs[0];
  }
  return pairs[0];
}
