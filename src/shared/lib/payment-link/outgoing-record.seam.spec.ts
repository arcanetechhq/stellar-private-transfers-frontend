import {
  createMemoryOutgoingRecordStore,
  createMemoryOutgoingStorage,
  outgoingRecords,
} from "./outgoing-record";

const LINK_ID = "abc123link";
const ACCOUNT = "GACCOUNTADDRESS111111111111111111111111111111111111111";
const OUTGOING = {
  linkId: LINK_ID,
  accountAddress: ACCOUNT,
  amount: "25",
  asset: "USDC",
  noteKind: "private note",
  nullifier: "9001",
};

describe("Seam: local outgoing record", () => {
  it("remembers the sending on the client that created the payment link", () => {
    const client = createMemoryOutgoingRecordStore();
    client.remember(OUTGOING);

    expect(client.read(LINK_ID)).toEqual(OUTGOING);
  });

  it("keeps the outgoing record for a later read on this client", () => {
    const storage = createMemoryOutgoingStorage();
    outgoingRecords(storage).remember(OUTGOING);

    expect(outgoingRecords(storage).read(LINK_ID)).toEqual(OUTGOING);
  });

  it("leaves a client without the record empty", () => {
    const sender = createMemoryOutgoingStorage();
    const otherDevice = createMemoryOutgoingStorage();
    outgoingRecords(sender).remember(OUTGOING);

    expect(outgoingRecords(otherDevice).read(LINK_ID)).toBeUndefined();
  });
});
