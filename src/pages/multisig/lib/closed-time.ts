import type { SharedAccountRequest } from "@arcanetech/privacy-sdk-stellar";

export function closedTime({
  receipt,
  closedAt,
}: SharedAccountRequest): number | undefined {
  return receipt?.time ?? closedAt;
}
