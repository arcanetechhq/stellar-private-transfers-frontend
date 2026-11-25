export const BLEND_LOGO_URL = "/assets/protocols/blend.svg";

export type PlacementProtocolId = "blend";

export type PlacementProtocol = {
  id: PlacementProtocolId;
};

export function placementProtocols(): PlacementProtocol[] {
  return [{ id: "blend" }];
}

export function placementProtocolPath(
  id: PlacementProtocolId,
  assetId: string,
): string {
  const parameters = new URLSearchParams();
  if (assetId.trim().length > 0) {
    parameters.set("assetId", assetId);
  }
  const query = parameters.toString();
  return query.length > 0 ? `/place/${id}?${query}` : `/place/${id}`;
}
