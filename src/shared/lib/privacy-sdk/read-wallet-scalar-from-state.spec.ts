jest.mock("@/store", () => ({}));
jest.mock("@/entities/wallet", () => ({
  selectWalletPublicKey: (state: { wallet?: { publicKey?: string } }) =>
    state.wallet?.publicKey,
}));
jest.mock("@arcanetech/privacy-sdk-stellar", () =>
  jest.requireActual(
    "../../../../node_modules/@arcanetech/privacy-sdk-stellar/src/state/read/snapshot.ts",
  ),
);
jest.mock("@arcanetech/privacy-sdk-stellar/transact", () => ({}));
jest.mock("./transact-context.js", () => ({
  getPrivacySdkClientOrThrow: () => {
    throw new Error("Privacy SDK client is unavailable");
  },
}));
jest.mock("@/shared/lib/privacy-sdk/index.js", () => ({
  DEFAULT_PRIVATE_ADDRESS_SIGN_NONCE: "main address",
}));

import { readWalletScalarFromState } from "./read-wallet-scalar-from-state";
import type { RootState } from "@/store";

const PUBLIC_KEY = "GCCF54SH7AJBAEX6GZLJSUNXJCGSY4YBO5IJRBXETXRG6SSGUX7OSTZD";
const NONCE = "main address";
const SCALAR_HEX_BYTES = 32;
const SCALAR = "ab".repeat(SCALAR_HEX_BYTES);
const PRIVATE_ADDRESS = "stpl1persistedscalaraddress";
const STORAGE_KEY = `privacy-sdk-state-v1:${PUBLIC_KEY}`;

function emptyReloadState(): RootState {
  return {
    wallet: { publicKey: PUBLIC_KEY },
    privacySdkState: {},
  } as RootState;
}

describe("Seam: spend scalar after page reload", () => {
  const stored = new Map<string, string>();

  beforeEach(() => {
    stored.clear();
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => stored.get(key),
        setItem: (key: string, value: string) => {
          stored.set(key, value);
        },
      },
    });
  });

  it("reuses the persisted spend scalar when Redux has not hydrated yet", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        wallet: {
          privateAddressRecords: {
            [`${PUBLIC_KEY}:${NONCE}`]: {
              owner: PUBLIC_KEY,
              nonce: NONCE,
              privateAddress: PRIVATE_ADDRESS,
              createdAt: 1,
            },
          },
          privateAddressScalars: {
            [`${PUBLIC_KEY}:${NONCE}`]: {
              owner: PUBLIC_KEY,
              nonce: NONCE,
              scalarHex: SCALAR,
            },
          },
          defaultPrivateAddressNonce: {
            [PUBLIC_KEY]: NONCE,
          },
        },
      }),
    );

    expect(
      readWalletScalarFromState({
        getState: emptyReloadState,
        publicKey: PUBLIC_KEY,
        privateAddressStpl1: PRIVATE_ADDRESS,
        defaultNonce: NONCE,
      }),
    ).toBe(SCALAR);
  });
});
