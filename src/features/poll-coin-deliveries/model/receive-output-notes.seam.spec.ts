import {
  configureStore,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import {
  coinReducer,
  selectCoinItems,
} from "@/entities/coin/model/coin-slice.js";
import { coinDeliveryReducer } from "@/entities/coin-deliveries/model/coin-delivery.js";
import { receiveOutputNotes, type DecryptOutputNote } from "./receive-output-notes.js";

jest.mock("@arcanetech/privacy-sdk-stellar", () =>
  jest.requireActual("../../../../test-shims/privacy-sdk-stellar.ts"),
);

jest.mock("@/entities/transaction", () => {
  const { createAction } = jest.requireActual("@reduxjs/toolkit") as typeof import("@reduxjs/toolkit");
  return { addTransaction: createAction("transaction/addTransaction"), replaceTransactionId: createAction("transaction/replaceTransactionId") };
});

jest.mock("@/shared/stellar/stellar-network-environment.js", () => ({
  getRequiredApiBaseUrl: () => "http://transfers.example",
}));

jest.mock("@/shared/lib/payment-link/read-owned-payment-link.js", () => ({
  readOwnedPrivatePaymentLink: jest.fn(async () => ({ known: false })),
}));

jest.mock("@/shared/lib/payment-link/sign-payment-link-proof.js", () => ({
  signPaymentLinkProof: async () => "c2ln",
}));

const PRIVATE_ADDRESS = "stpl1recipient";
const ASSET_ID = "USDC";
const LOOKUP_ASSET = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";
const POOL = "CPOOLADDRESS00000000000000000000000000000";
const PUBLIC_KEY = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";
const FIELD_HEX_LENGTH = 32;
const CIPHERTEXT_HEX_LENGTH = 64;
const SCALAR = "aa".repeat(FIELD_HEX_LENGTH);
const COMMITMENT = "ab".repeat(FIELD_HEX_LENGTH);
const ENCRYPTED = "cd".repeat(CIPHERTEXT_HEX_LENGTH);
const EPHEMERAL_X = "11".repeat(FIELD_HEX_LENGTH);
const EPHEMERAL_Y = "22".repeat(FIELD_HEX_LENGTH);
const STELLAR_TX_ID = "ab".repeat(FIELD_HEX_LENGTH);
const COMMITMENT_TAG_LENGTH = 12;
const SYNTHETIC_TX_ID = `output-note-${COMMITMENT.slice(0, COMMITMENT_TAG_LENGTH)}`;

type SeamTransaction = {
  id: string;
  type?: "received";
  invoicePayment?: { paymentLinkId: string; invoiceId: string };
};

function createTestStore(initialIds: string[] = []) {
  const transactions = createSlice({
    name: "transaction",
    initialState: {
      items: initialIds.map((id) => ({ id })) as SeamTransaction[],
    },
    reducers: {
      addTransaction: (state, action: PayloadAction<SeamTransaction>) => {
        const index = state.items.findIndex(
          (item) => item.id === action.payload.id,
        );
        if (index === -1) {
          state.items.unshift(action.payload);
          return;
        }
        state.items[index] = action.payload;
      },
      replaceTransactionId: (
        state,
        action: PayloadAction<{ from: string; to: string }>,
      ) => {
        const index = state.items.findIndex(
          (item) => item.id === action.payload.from,
        );
        if (index === -1) {
          return;
        }
        state.items[index] = { id: action.payload.to };
      },
    },
  });
  return configureStore({
    reducer: {
      coin: coinReducer,
      coinDelivery: coinDeliveryReducer,
      transaction: transactions.reducer,
    },
    preloadedState: {
      coin: { items: [] },
      coinDelivery: { tagsByAssetId: {}, tagsHydrated: true },
      transaction: {
        items: initialIds.map((id) => ({ id, type: "received" as const })),
      },
    },
  });
}

function selectTransactionIds(store: ReturnType<typeof createTestStore>) {
  return store.getState().transaction.items.map((item) => item.id);
}

async function decryptFixture() {
  return {
    value: "10000000", assetHi: "1", assetLo: "2", nullifier: "3",
    secret: "4", applicationId: "5", commitmentHex: COMMITMENT,
  };
}

async function receiveFixture(
  store: ReturnType<typeof createTestStore>,
  input: {
    seenTags?: string[];
    localTransactionIds?: string[];
    commitment?: string;
    txId?: string;
    decryptNote?: DecryptOutputNote;
  } = {},
) {
  await receiveOutputNotes({
    origin: "http://core.example/api/private-data",
    privateAddress: PRIVATE_ADDRESS,
    lookupAsset: LOOKUP_ASSET,
    recipientScalarHex: SCALAR,
    assetId: ASSET_ID,
    poolContract: POOL,
    publicKey: PUBLIC_KEY,
    seenTags: input.seenTags ?? [],
    coinItems: selectCoinItems(store.getState()),
    localTransactionIds:
      input.localTransactionIds ??
      store.getState().transaction.items.map((item) => item.id),
    localTransactions: store.getState().transaction.items.map((item) => ({
      id: item.id, type: item.type ?? "received", invoicePayment: item.invoicePayment,
    })),
    dispatch: store.dispatch,
    loadRecords: async () => [
      {
        encryptedData: ENCRYPTED,
        ephemeralX: EPHEMERAL_X,
        ephemeralY: EPHEMERAL_Y,
        ...(input.commitment ? { commitment: input.commitment } : {}),
        ...(input.txId ? { txId: input.txId } : {}),
      },
    ],
    decryptNote: input.decryptNote ?? decryptFixture,
    assessIncomingNote: async () => ({ kind: "spendable" }),
    persistSpendableCoinToSdk: async () => {},
  });
}

type DecryptCapture = Pick<Parameters<DecryptOutputNote>[0], "recipientScalarHex" | "ephemeralX" | "ephemeralY">;

function captureDecrypt(decryptedWith: DecryptCapture[]) {
  return async (decryptInput: DecryptCapture) => {
    decryptedWith.push({
      recipientScalarHex: decryptInput.recipientScalarHex,
      ephemeralX: decryptInput.ephemeralX,
      ephemeralY: decryptInput.ephemeralY,
    });
    return decryptFixture();
  };
}

async function withFetchCapture<T>(
  run: (uploads: string[]) => Promise<T>,
): Promise<{ result: T; uploads: string[] }> {
  const uploads: string[] = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (request: RequestInfo | URL) => {
    uploads.push(String(request));
    return new Response(undefined, { status: 500 });
  }) as typeof fetch;
  try {
    return { result: await run(uploads), uploads };
  } finally {
    globalThis.fetch = originalFetch;
  }
}

describe("output note receive", () => {
  it("decrypts with the recipient scalar and the returned public point", async () => {
    const store = createTestStore();
    const decryptedWith: DecryptCapture[] = [];
    const { uploads } = await withFetchCapture(async () => {
      await receiveFixture(store, {
        decryptNote: captureDecrypt(decryptedWith),
      });
    });

    expect(decryptedWith).toEqual([
      {
        recipientScalarHex: SCALAR,
        ephemeralX: EPHEMERAL_X,
        ephemeralY: EPHEMERAL_Y,
      },
    ]);
    expect(selectCoinItems(store.getState())[0]?.commitmentHex).toBe(
      COMMITMENT,
    );
    expect(uploads).toEqual([]);
  });

  it("records the Stellar transaction id from the Core output note", async () => {
    const store = createTestStore();
    await receiveFixture(store, {
      commitment: COMMITMENT,
      txId: STELLAR_TX_ID,
    });
    expect(selectTransactionIds(store)).toEqual([STELLAR_TX_ID]);
  });

  it("replaces a synthetic output-note id when Core later returns txId", async () => {
    const store = createTestStore([SYNTHETIC_TX_ID]);
    await receiveFixture(store, {
      seenTags: [ENCRYPTED],
      localTransactionIds: [SYNTHETIC_TX_ID],
      commitment: COMMITMENT,
      txId: STELLAR_TX_ID,
    });
    expect(selectTransactionIds(store)).toEqual([STELLAR_TX_ID]);
  });

  it("records the incoming transfer when the owned payment-link read fails", async () => {
    const { readOwnedPrivatePaymentLink } = jest.requireMock(
      "@/shared/lib/payment-link/read-owned-payment-link.js",
    ) as {
      readOwnedPrivatePaymentLink: jest.Mock;
    };
    readOwnedPrivatePaymentLink.mockRejectedValueOnce(
      new Error("owned link read failed"),
    );
    const store = createTestStore();
    await receiveFixture(store, {
      commitment: COMMITMENT,
      txId: STELLAR_TX_ID,
    });
    expect(selectTransactionIds(store)).toEqual([STELLAR_TX_ID]);
    expect(store.getState().coinDelivery.tagsByAssetId[ASSET_ID] ?? []).toEqual(
      [],
    );

    readOwnedPrivatePaymentLink.mockResolvedValueOnce({
      known: true,
      invoiceId: "invoice-rent",
    });
    await receiveFixture(store, {
      seenTags: store.getState().coinDelivery.tagsByAssetId[ASSET_ID] ?? [],
      commitment: COMMITMENT,
      txId: STELLAR_TX_ID,
    });
    expect(store.getState().transaction.items[0]?.invoicePayment).toEqual({
      paymentLinkId: COMMITMENT,
      invoiceId: "invoice-rent",
    });
  });
});
