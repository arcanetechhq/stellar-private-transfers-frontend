import type { OutgoingRecord } from "@/shared/lib/payment-link/outgoing-record";
import { paymentLinkPageAfterRead } from "./private-payment-link-view";

const RECORD: OutgoingRecord = {
  linkId: "abc123link",
  accountAddress: "GDESTINATIONACCOUNT111111111111111111111111111111111111",
  amount: "25",
  asset: "USDC",
  noteKind: "private note",
  nullifier: "9001",
};

const SENDING = {
  heading: "Outgoing record",
  accountAddress: "GDESTINATIONACCOUNT111111111111111111111111111111111111",
  amount: "25",
  asset: "USDC",
  noteKind: "private note",
} as const;

describe("Seam: payment-link page and the outgoing record", () => {
  it(
    "shows the sending and that the nullifier is on the network when the read is unknown",
    expectNullifierOnNetwork,
  );
  it("shows that the nullifier is not on the network", expectNullifierNotOnNetwork);
  it("still shows the sending when the nullifier lookup fails", expectLookupFailureStillShowsSending);
  it(
    "shows the empty unknown page to a client without the outgoing record",
    expectUnknownPageWithoutRecord,
  );
  it("keeps the sealed private note when the read is known", expectKnownReadKeepsSealedNote);
});

async function expectNullifierOnNetwork(): Promise<void> {
  const view = await paymentLinkPageAfterRead({
    read: { known: false },
    outgoingRecord: RECORD,
    lookupNullifier: async (nullifier) => nullifier === "9001",
  });
  expect(view).toEqual({ ...SENDING, nullifierPresence: "on the network" });
}

async function expectNullifierNotOnNetwork(): Promise<void> {
  const view = await paymentLinkPageAfterRead({
    read: { known: false },
    outgoingRecord: RECORD,
    lookupNullifier: async () => false,
  });
  expect(view).toEqual({ ...SENDING, nullifierPresence: "not on the network" });
}

async function expectLookupFailureStillShowsSending(): Promise<void> {
  const view = await paymentLinkPageAfterRead({
    read: { known: false },
    outgoingRecord: RECORD,
    lookupNullifier: async () => {
      throw new Error("rpc down");
    },
  });
  expect(view).toEqual({ ...SENDING, nullifierPresence: "not on the network" });
}

async function expectUnknownPageWithoutRecord(): Promise<void> {
  const view = await paymentLinkPageAfterRead({
    read: { known: false },
    lookupNullifier: async () => {
      throw new Error("no record to look up");
    },
  });
  expect(view).toEqual({ heading: "Unknown link" });
  expect(view).not.toHaveProperty("amount");
  expect(view).not.toHaveProperty("accountAddress");
  expect(view).not.toHaveProperty("nullifierPresence");
}

async function expectKnownReadKeepsSealedNote(): Promise<void> {
  const view = await paymentLinkPageAfterRead({
    read: {
      known: true,
      kind: "private note",
      encryptedData: "aabb",
      ephemeralX: "ex",
      ephemeralY: "ey",
      commitment: "cc",
    },
    outgoingRecord: RECORD,
    lookupNullifier: async () => {
      throw new Error("owner read does not need the nullifier");
    },
  });
  expect(view).toEqual({
    heading: "private note",
    encryptedData: "aabb",
  });
}
