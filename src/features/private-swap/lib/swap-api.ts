import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import type { SwapRole, SwapSession } from "../model/swap-types";

export type SwapOrderBody = {
  expires: number;
  disclosure: number;
  terms: string;
  makerKey: string;
  takerKey: string;
};

export type SwapLegBody = {
  role: SwapRole;
  fillId: string;
  order: SwapOrderBody;
  leg: { proof: string; signals: string; ciphertext: string; consent: string };
};

async function request(path: string, body?: unknown): Promise<SwapSession> {
  const response = await fetch(`${getRequiredApiBaseUrl()}/swaps${path}`, {
    ...(body === undefined
      ? {}
      : {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        }),
  });
  const payload = (await response.json()) as SwapSession & { message?: string };
  if (!response.ok) {
    throw new Error(payload.message ?? "swap_request_failed");
  }
  return payload;
}

export const swapApi = {
  create: (input: { id: string; offer: string }) => request("", input),
  read: (id: string) => request(`/${id}`),
  accept: (id: string, acceptance: string) =>
    request(`/${id}/acceptance`, { acceptance }),
  submitLeg: (id: string, body: SwapLegBody) => request(`/${id}/legs`, body),
  cancel: (
    id: string,
    authorization?: { role: SwapRole; signature: string },
  ) => request(`/${id}/cancellation`, authorization ? { authorization } : {}),
};
