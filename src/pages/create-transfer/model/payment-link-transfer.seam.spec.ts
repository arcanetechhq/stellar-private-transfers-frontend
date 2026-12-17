import {
  paymentLinkTransferFields,
  submitTransferBesidePaymentLink,
  type SealedPrivateNote,
} from "./payment-link-transfer";
import { linkGenerationChoice } from "./link-generation-choice";
import { ordinaryUnregisteredNotice } from "./ordinary-unregistered-notice";
import { transferFormNotice } from "./transfer-form-notice";

const ACCOUNT = "GDSTRMSY2K2P3Y6Q2Q7N2K3N4N5N6N7N8N9NABCDEFGHIJKLMNOPQRSTU";
const ORIGIN = "https://pay.example";
const LINK_ID = "abc123link";
const SEALED = {
  encryptedData: "aa",
  ephemeralX: "11",
  ephemeralY: "22",
  commitment: "33",
};

type BesideCall = {
  calls: string[];
  submitTransfer: () => Promise<{ txId: string }>;
  readSealedPrivateNote: () => Promise<SealedPrivateNote>;
  createPaymentLink: () => Promise<{ linkId: string }>;
};

function recordingCalls(submitTransfer: () => Promise<{ txId: string }>): BesideCall {
  const calls: string[] = [];
  return {
    calls,
    submitTransfer,
    readSealedPrivateNote: async () => {
      calls.push("sealed");
      return SEALED;
    },
    createPaymentLink: async () => {
      calls.push("create");
      return { linkId: LINK_ID };
    },
  };
}

describe("Seam: Generate link on the transfer form", () => {
  it(
    "keeps link generation off on a transfer and absent from withdrawal",
    expectLinkGenerationOffByDefault,
  );
  it(
    "keeps today's unregistered notice when link generation is off",
    expectOrdinaryUnregisteredNotice,
  );
  it(
    "warns that the transfer will be public when link generation is on for an account address with no private address",
    expectPublicTransferWarning,
  );
  it(
    "submits an ordinary transfer and does not create a payment link when link generation is off",
    expectOrdinaryTransferSkipsLink,
  );
  it(
    "creates an escrow note after a submitted transfer to an account address with no private address",
    expectUnregisteredTransferCreatesEscrowLink,
  );
  it(
    "creates the payment link only after a submitted transfer to a registered account address",
    expectRegisteredTransferCreatesLink,
  );
  it(
    "does not create a payment link when the transfer is not submitted",
    expectFailedTransferSkipsLink,
  );
  it(
    "marks a payment-link transfer and leaves an ordinary transfer unmarked",
    expectPaymentLinkTransferMark,
  );
});

function expectLinkGenerationOffByDefault(): void {
  expect(linkGenerationChoice("transfer")).toEqual({ shown: true, on: false });
  expect(linkGenerationChoice("withdrawal")).toEqual({
    shown: false,
    on: false,
  });
}

function expectOrdinaryUnregisteredNotice(): void {
  expect(ordinaryUnregisteredNotice()).toEqual({
    title: "Recipient is not registered",
    description:
      "You can still send privately. The recipient claims the funds after they register.",
  });
  expect(
    transferFormNotice({
      linkGeneration: false,
      registryStatus: "unregistered",
    }),
  ).toEqual({
    title: "Recipient is not registered",
    description:
      "You can still send privately. The recipient claims the funds after they register.",
  });
}

function expectPublicTransferWarning(): void {
  expect(
    transferFormNotice({
      linkGeneration: true,
      registryStatus: "unregistered",
    }),
  ).toEqual({
    title: "The transfer will be public",
    description:
      "This account address has no private address. The payment link keeps an escrow note.",
  });
  expect(
    transferFormNotice({
      linkGeneration: true,
      registryStatus: "registered",
    }),
  ).toBeUndefined();
}

async function expectOrdinaryTransferSkipsLink(): Promise<void> {
  const recorded = recordingCalls(async () => {
    recorded.calls.push("submit");
    return { txId: "tx-ordinary" };
  });
  const result = await submitTransferBesidePaymentLink({
    linkGeneration: false,
    registryStatus: "registered",
    accountAddress: ACCOUNT,
    appOrigin: ORIGIN,
    ...recorded,
  });
  expect(recorded.calls).toEqual(["submit"]);
  expect(result).toEqual({ txId: "tx-ordinary" });
}

async function expectUnregisteredTransferCreatesEscrowLink(): Promise<void> {
  const calls: string[] = [];
  const result = await submitTransferBesidePaymentLink({
    linkGeneration: true,
    registryStatus: "unregistered",
    accountAddress: ACCOUNT,
    appOrigin: ORIGIN,
    submitTransfer: async () => {
      calls.push("submit");
      return { txId: "tx-escrow", escrowNonce: "4" };
    },
    readSealedPrivateNote: async () => {
      calls.push("sealed");
      return SEALED;
    },
    createPaymentLink: async () => {
      calls.push("private");
      return { linkId: LINK_ID };
    },
    createEscrowPaymentLink: async (note) => {
      calls.push("escrow");
      expect(note).toEqual({
        accountAddress: ACCOUNT,
        nonce: "4",
        transactionId: "tx-escrow",
      });
      return { linkId: LINK_ID };
    },
  });
  expect(calls).toEqual(["submit", "escrow"]);
  expect(result.paymentLink).toBe(`${ORIGIN}/payment-links/${LINK_ID}`);
  expect(result.paymentLink).not.toContain(ACCOUNT);
}

async function expectRegisteredTransferCreatesLink(): Promise<void> {
  const calls: string[] = [];
  const result = await submitTransferBesidePaymentLink({
    linkGeneration: true,
    registryStatus: "registered",
    accountAddress: ACCOUNT,
    appOrigin: ORIGIN,
    submitTransfer: async () => {
      calls.push("submit");
      return { txId: "tx-private" };
    },
    readSealedPrivateNote: async () => {
      calls.push("sealed");
      return SEALED;
    },
    createPaymentLink: async (note) => {
      calls.push("create");
      expect(note.accountAddress).toBe(ACCOUNT);
      expect(note).not.toHaveProperty("openedSecret");
      expect(note.commitment).toBe(SEALED.commitment);
      return { linkId: LINK_ID };
    },
  });
  expect(calls).toEqual(["submit", "sealed", "create"]);
  expect(result.paymentLink).toBe(`${ORIGIN}/payment-links/${LINK_ID}`);
  expect(result.paymentLink).not.toContain(ACCOUNT);
}

function expectPaymentLinkTransferMark(): void {
  expect(paymentLinkTransferFields(true)).toEqual({
    paymentLinkTransfer: true,
  });
  expect(paymentLinkTransferFields(false)).toEqual({});
}

async function expectFailedTransferSkipsLink(): Promise<void> {
  const recorded = recordingCalls(async () => {
    recorded.calls.push("submit");
    throw new Error("transfer failed");
  });
  await expect(
    submitTransferBesidePaymentLink({
      linkGeneration: true,
      registryStatus: "registered",
      accountAddress: ACCOUNT,
      appOrigin: ORIGIN,
      ...recorded,
    }),
  ).rejects.toThrow("transfer failed");
  expect(recorded.calls).toEqual(["submit"]);
}
