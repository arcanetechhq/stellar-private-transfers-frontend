import { neededLinks } from "./needed-links";
import { isOpenInForm, trackNeededLink } from "./track-needed-link";

const CREATED_AT = "2026-12-28T12:00:00.000Z";
const TRANSFER = { accountAddress: "GRECIPIENT", amount: "25", asset: "USDC" };
const STARTED = {
  walletPublicKey: "GSENDER",
  operationId: "operation-1",
  recipientCommitment: "33",
  escrowNonce: "4",
};
const RECORD = { ...TRANSFER, ...STARTED, createdAt: CREATED_AT };

function track(kind: "waiting" | "unknown" = "waiting") {
  const stored = new Map<string, string>();
  const links = neededLinks({
    getItem: (key) => stored.get(key),
    setItem: (key, value) => {
      stored.set(key, value);
    },
  });
  const tracker = trackNeededLink(TRANSFER, {
    links,
    readOutcome: async () => ({ kind }),
    now: () => new Date(CREATED_AT),
  });
  return { links, tracker };
}

describe("trackNeededLink", () => {
  it("remembers the link before the transfer is sent", () => {
    const { links, tracker } = track();
    tracker.start(STARTED);
    expect(links.list()).toEqual([RECORD]);
    expect(isOpenInForm("operation-1")).toBe(true);
    tracker.finish();
    expect(isOpenInForm("operation-1")).toBe(false);
  });

  it("keeps the created link for the transfer details", () => {
    const { links, tracker } = track();
    tracker.start(STARTED);
    tracker.sent("tx-1");
    tracker.created("https://pay.example/link");
    expect(links.list()).toEqual([
      {
        ...RECORD,
        transactionId: "tx-1",
        paymentLinkUrl: "https://pay.example/link",
      },
    ]);
  });

  it("promises a later link only when the relay can still answer", async () => {
    const waiting = track("waiting");
    waiting.tracker.start(STARTED);
    await expect(waiting.tracker.failed("outcome_unknown")).resolves.toBe(true);
    expect(waiting.links.list()).toEqual([RECORD]);

    const unanswered = track("unknown");
    unanswered.tracker.start(STARTED);
    await expect(unanswered.tracker.failed("outcome_unknown")).resolves.toBe(
      false,
    );
    expect(unanswered.links.list()).toEqual([]);
  });

  it("forgets the link of a transfer that was not sent", async () => {
    const { links, tracker } = track();
    tracker.start(STARTED);
    await expect(tracker.failed("Transfer failed")).resolves.toBe(false);
    expect(links.list()).toEqual([]);
  });

  it("does nothing when the transfer never started", async () => {
    const { links, tracker } = track();
    await expect(tracker.failed("User rejected")).resolves.toBe(false);
    tracker.finish();
    expect(links.list()).toEqual([]);
  });
});
