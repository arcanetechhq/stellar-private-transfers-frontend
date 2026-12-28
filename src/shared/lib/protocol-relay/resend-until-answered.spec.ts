import { resendUntilAnswered } from "./resend-until-answered";
import type { RelayRequestAccepted } from "./types.js";

const HTTP_BAD_GATEWAY = 502;
const HTTP_CONFLICT = 409;
const HTTP_UNAVAILABLE = 503;
const ALL_SENDS = 4;

const ACCEPTED: RelayRequestAccepted = {
  relayRequestId: "request-1",
  status: "accepted",
  createdAt: "2026-12-28T12:00:00.000Z",
  statusUrl: "/relay-requests/request-1",
};

function refusal(reason: string, httpStatus: number): Error {
  return Object.assign(new Error(reason), { reason, httpStatus });
}

function relay() {
  return jest.fn<Promise<RelayRequestAccepted>, []>();
}

const noDelay = async () => {};

describe("resendUntilAnswered", () => {
  it("sends once when the relay answers", async () => {
    const send = relay().mockResolvedValue(ACCEPTED);
    await expect(resendUntilAnswered(send, noDelay)).resolves.toBe(ACCEPTED);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("sends the package again after a lost answer", async () => {
    const send = relay()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockRejectedValueOnce(refusal("infrastructure_failed", HTTP_BAD_GATEWAY))
      .mockResolvedValueOnce({ ...ACCEPTED, relayRequestId: "" })
      .mockResolvedValueOnce(ACCEPTED);
    await expect(resendUntilAnswered(send, noDelay)).resolves.toBe(ACCEPTED);
  });

  it("does not repeat a package the relay refused", async () => {
    for (const refused of [
      refusal("rate_limited", HTTP_UNAVAILABLE),
      refusal("invalid_package", HTTP_CONFLICT),
    ]) {
      const send = relay().mockRejectedValue(refused);
      await expect(resendUntilAnswered(send, noDelay)).rejects.toBe(refused);
      expect(send).toHaveBeenCalledTimes(1);
    }
  });

  it("does not take a busy relay for a refusal after a lost answer", async () => {
    const send = relay()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockRejectedValue(refusal("rate_limited", HTTP_UNAVAILABLE));
    await expect(resendUntilAnswered(send, noDelay)).rejects.toThrow(
      "The relay did not answer.",
    );
    expect(send).toHaveBeenCalledTimes(ALL_SENDS);
  });

  it("believes a refusal of the package itself after a lost answer", async () => {
    const refused = refusal("conflicting_payload", HTTP_CONFLICT);
    const send = relay()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockRejectedValueOnce(refused);
    await expect(resendUntilAnswered(send, noDelay)).rejects.toBe(refused);
  });
});
