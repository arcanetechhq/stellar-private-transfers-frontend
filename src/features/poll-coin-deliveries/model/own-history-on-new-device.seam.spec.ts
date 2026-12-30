import { configureStore } from "@reduxjs/toolkit";
import {
  coinReducer,
  selectCoinItems,
} from "@/entities/coin/model/coin-slice.js";
import type { CoinWithMetadata } from "@/entities/coin/model/coin.js";
import { coinDeliveryReducer } from "@/entities/coin-deliveries/model/coin-delivery.js";
import {
  selectTransactions,
  transactionReducer,
} from "@/entities/transaction/model/transaction.js";

jest.mock("@arcanetech/privacy-sdk-stellar", () =>
  jest.requireActual("../../../../test-shims/privacy-sdk-stellar.ts"),
);

jest.mock("@/shared/lib/privacy-sdk/transact-context.js", () => ({}));

jest.mock("@/entities/transaction", () => ({
  ...jest.requireActual("@/entities/transaction/model/transaction"),
  ...jest.requireActual("@/entities/transaction/lib/build-user-transaction"),
}));

jest.mock("@/shared/stellar/stellar-network-environment.js", () => ({
  getRequiredPrivacyPoolContractId: () => "CPOOL",
}));

jest.mock("./resolve-incoming-invoice-payment.js", () => ({
  resolveIncomingInvoicePayment: async () => ({ kind: "none" }),
}));

import { processIncomingDeliveryRows } from "./process-incoming-delivery-rows.js";
import type { OwnTransactionDetails } from "./resolve-delivery-origin.js";

const HEX_LENGTH = 64;
const STROOPS = 10_000_000;
const PAYMENT_TX = "a".repeat(HEX_LENGTH);
const SPEND_TX = "b".repeat(HEX_LENGTH);
const RECIPIENT = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";
const PAID_AT = "2026-12-30T08:00:00.000Z";
const SPENT_AT = "2026-12-30T08:05:00.000Z";
const OPENED_AT = "2027-01-02T00:00:00.000Z";

type Note = { place: number; amount: number; txId: string };

const PAYMENT: Note = { place: 5, amount: 2, txId: PAYMENT_TX };
const CHANGE: Note = { place: 6, amount: 0.9, txId: SPEND_TX };

const commitmentHex = (note: Note) =>
  note.place.toString().padStart(HEX_LENGTH, "0");
const commitment = (note: Note) => note.place.toString();

function decrypted(note: Note) {
  return {
    commitmentHex: commitmentHex(note),
    coin: {
      value: String(Math.round(note.amount * STROOPS)),
      nullifier: "1",
      secret: "2",
      commitment: commitment(note),
      asset_hi: "0",
      asset_lo: "1",
    },
    amountDisplay: note.amount,
    txId: note.txId,
  };
}

const spendDetails = (
  extra: Partial<OwnTransactionDetails> = {},
): OwnTransactionDetails => ({
  createdAt: SPENT_AT,
  commitments: ["f".repeat(HEX_LENGTH), commitmentHex(CHANGE)],
  spentCommitments: [commitment(PAYMENT)],
  ...extra,
});

const createStore = (items: CoinWithMetadata[] = []) =>
  configureStore({
    reducer: {
      coin: coinReducer,
      coinDelivery: coinDeliveryReducer,
      transaction: transactionReducer,
    },
    preloadedState: { coin: { items } },
  });

async function openOnNewDevice(input: {
  notes: Note[];
  spent?: Note[];
  spend?: () => Promise<OwnTransactionDetails | undefined>;
  store?: ReturnType<typeof createStore>;
}) {
  const store = input.store ?? createStore();
  const localTransactions = selectTransactions(store.getState());
  await processIncomingDeliveryRows({
    rows: input.notes.map((_note, index) => ({
      id: index,
      tag_base64: `tag-${index}`,
      created_at: OPENED_AT,
    })),
    seenTags: [],
    coinItems: selectCoinItems(store.getState()),
    recipientScalarHex: "aa",
    privateAddress: "stpl1me",
    assetId: "XLM",
    poolContract: "CPOOL",
    publicKey: "GME",
    localTransactionIds: localTransactions.map((item) => item.id),
    localTransactions,
    dispatch: store.dispatch,
    decryptDeliveryRow: async (row) => decrypted(input.notes[row.id]),
    assessIncomingNote: async ({ commitmentHex: hex }) =>
      input.spent?.some((note) => commitmentHex(note) === hex)
        ? { kind: "dead", reason: "nullifier_consumed" }
        : { kind: "spendable" },
    readOwnTransaction: async ({ txHash }) =>
      txHash === SPEND_TX
        ? (input.spend ?? (async () => spendDetails()))()
        : { createdAt: PAID_AT, spentCommitments: [] },
    markDeliveryProcessed: async () => {},
    persistSpendableCoinToSdk: async () => {},
  });
  return store;
}

const historyOf = (store: ReturnType<typeof createStore>) =>
  selectTransactions(store.getState())
    .map(({ id, type, amount, counterparty, status, date }) => ({
      id, type, amount, counterparty, status, date,
    }))
    .toSorted((left, right) => left.date.localeCompare(right.date));

const RECEIVED = {
  id: PAYMENT_TX, type: "received", amount: 2, counterparty: PAYMENT_TX,
  status: "completed", date: PAID_AT,
};
const WITHDRAWN = {
  id: SPEND_TX, type: "withdrawal", amount: 1, counterparty: RECIPIENT,
  status: "completed", date: SPENT_AT,
};
const withdrawal = async () =>
  spendDetails({
    publicWithdrawal: { amount: String(STROOPS), recipient: RECIPIENT },
  });

describe("own history in another browser", () => {
  it.each([
    ["payment first", [PAYMENT, CHANGE]],
    ["change first", [CHANGE, PAYMENT]],
  ])("shows the payment and the withdrawal: %s", async (_order, notes) => {
    const store = await openOnNewDevice({
      notes, spent: [PAYMENT], spend: withdrawal,
    });
    expect(historyOf(store)).toEqual([RECEIVED, WITHDRAWN]);
    expect(
      selectCoinItems(store.getState())
        .filter((coin) => coin.status === "finalized")
        .map((coin) => coin.amountDisplay),
    ).toEqual([CHANGE.amount]);
  });

  it("shows a private transfer with everything that left the account", async () => {
    const store = await openOnNewDevice({
      notes: [PAYMENT, CHANGE], spent: [PAYMENT],
    });
    expect(historyOf(store)[1]).toMatchObject({
      type: "sent", amount: 1.1, counterparty: "",
    });
  });

  it("recognizes a spend made elsewhere while this browser holds the note", async () => {
    const store = await openOnNewDevice({ notes: [PAYMENT] });
    await openOnNewDevice({ notes: [CHANGE], spend: withdrawal, store });
    expect(historyOf(store)).toEqual([RECEIVED, WITHDRAWN]);
  });

  it("does not count a second delivery of the same note", async () => {
    const store = await openOnNewDevice({
      notes: [PAYMENT, { ...PAYMENT, txId: SPEND_TX }], spent: [PAYMENT],
    });
    expect(historyOf(store)).toEqual([RECEIVED]);
  });

  it("still credits the money when the network does not return the transaction", async () => {
    const store = await openOnNewDevice({
      notes: [CHANGE],
      spend: async () => {
        throw new Error("Transaction not found");
      },
    });
    expect(historyOf(store)[0]).toMatchObject({
      type: "received", amount: CHANGE.amount, date: OPENED_AT,
    });
    expect(selectCoinItems(store.getState())[0]?.status).toBe("finalized");
  });
});
