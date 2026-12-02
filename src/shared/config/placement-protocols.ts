export const BLEND_LOGO_URL = "/assets/protocols/blend.svg";
export const ALULA_LOGO_URL = "/assets/protocols/alula.jpg";
export const XOXNO_LOGO_URL = "/assets/protocols/xoxno.png";
export const XCCY_LOGO_URL = "/assets/protocols/xccy.svg";

export type PlacementProtocolId = "blend" | "xccy";

export type PlacementProtocol = {
  id: PlacementProtocolId;
  logoUrl: string;
};

export function placementProtocols(): PlacementProtocol[] {
  return [
    { id: "blend", logoUrl: BLEND_LOGO_URL },
    { id: "xccy", logoUrl: XCCY_LOGO_URL },
  ];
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
