import type { OperationOutcome } from "@/shared/lib/protocol-relay/operation-outcome";
import { neededLinkSweep } from "./create-needed-links";
import { type NeededLink, type NeededLinks, neededLinks } from "./needed-links";

const WALLET = "GSENDER";
const URL = "https://pay.example/payment-links/link-1";
const MAX_ATTEMPTS = 5;
const NOW = new Date("2026-12-28T12:00:00.000Z");
const LINK: NeededLink = {
  operationId: "operation-1",
  walletPublicKey: WALLET,
  accountAddress: "GRECIPIENT",
  amount: "25",
  asset: "USDC",
  createdAt: "2026-12-28T11:00:00.000Z",
  recipientCommitment: "33",
};

function memoryLinks(...links: NeededLink[]): NeededLinks {
  const stored = new Map<string, string>();
  const store = neededLinks({
    getItem: (key) => stored.get(key),
    setItem: (key, value) => {
      stored.set(key, value);
    },
  });
  for (const link of links) {
    store.save(link);
  }
  return store;
}

function sweepPorts(links: NeededLinks, outcome: OperationOutcome) {
  return {
    links,
    readOutcome: async () => outcome,
    createLink: jest.fn(async () => URL),
    isOpenInForm: () => false,
    now: () => NOW,
  };
}

function readStored(value: string): NeededLink[] {
  return neededLinks({ getItem: () => value, setItem: jest.fn() }).list();
}

const SENT: OperationOutcome = { kind: "sent", txId: "tx-1" };

describe("neededLinks", () => {
  it("skips broken storage and broken records", () => {
    expect(readStored("{broken")).toEqual([]);
    expect(readStored(JSON.stringify([LINK, { operationId: "x" }]))).toEqual([LINK]);
  });

  it("does not stop a transfer when the storage is full", () => {
    jest.spyOn(console, "error").mockImplementation(jest.fn());
    const store = neededLinks({
      getItem: jest.fn(),
      setItem: () => {
        throw new Error("full");
      },
    });
    expect(() => store.save(LINK)).not.toThrow();
    jest.restoreAllMocks();
  });
});

describe("neededLinkSweep", () => {
  it("creates the link once the transfer went through", async () => {
    const links = memoryLinks(LINK);
    const ports = sweepPorts(links, SENT);
    const sweep = neededLinkSweep(ports);
    await sweep(WALLET);
    await sweep(WALLET);
    expect(ports.createLink).toHaveBeenCalledTimes(1);
    expect(links.list()).toEqual([
      { ...LINK, transactionId: "tx-1", paymentLinkUrl: URL },
    ]);
  });

  it("waits for the relay and drops a transfer that failed", async () => {
    const waiting = memoryLinks(LINK);
    await neededLinkSweep(sweepPorts(waiting, { kind: "waiting" }))(WALLET);
    expect(waiting.list()).toEqual([LINK]);
    const failed = memoryLinks(LINK);
    await neededLinkSweep(sweepPorts(failed, { kind: "notSent" }))(WALLET);
    expect(failed.list()).toEqual([]);
  });

  it("forgets after a week a transfer nobody can tell about", async () => {
    const old = { ...LINK, createdAt: "2026-12-20T11:00:00.000Z" };
    const recent = { ...LINK, operationId: "operation-2" };
    const links = memoryLinks(old, recent);
    await neededLinkSweep(sweepPorts(links, { kind: "unknown" }))(WALLET);
    expect(links.list()).toEqual([recent]);
  });

  it("leaves other wallets and an open form alone", async () => {
    const links = memoryLinks(LINK);
    const ports = sweepPorts(links, SENT);
    await neededLinkSweep(ports)("GOTHER");
    await neededLinkSweep({ ...ports, isOpenInForm: () => true })(WALLET);
    expect(ports.createLink).not.toHaveBeenCalled();
  });

  it("stops after a few failed attempts and keeps the record", async () => {
    jest.spyOn(console, "error").mockImplementation(jest.fn());
    const links = memoryLinks(LINK);
    const createLink = jest.fn(async () => {
      throw new Error("down");
    });
    const sweep = neededLinkSweep({ ...sweepPorts(links, SENT), createLink });
    for (let run = 0; run <= MAX_ATTEMPTS; run += 1) {
      await sweep(WALLET);
    }
    expect(createLink).toHaveBeenCalledTimes(MAX_ATTEMPTS);
    expect(links.list()).toEqual([{ ...LINK, transactionId: "tx-1" }]);
    jest.restoreAllMocks();
  });
});
