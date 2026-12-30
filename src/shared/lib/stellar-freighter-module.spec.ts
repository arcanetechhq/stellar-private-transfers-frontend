import { describe, expect, it, jest } from "@jest/globals";

const CONNECTED = "GCONNECTED";
const OTHER = "GOTHER";
let signerAddress: string | undefined;
let signedTxXdr: string | undefined = "xdr";

jest.mock("@stellar/freighter-api", () => ({}));
jest.mock("@creit-tech/stellar-wallets-kit/modules/freighter", () => ({
  FreighterModule: class {
    async signTransaction() {
      return { signedTxXdr, signerAddress };
    }
    async signAuthEntry() {
      return { signedAuthEntry: "entry", signerAddress };
    }
    async signMessage() {
      return { signedMessage: "message", signerAddress };
    }
  },
}));

import { DirectFreighterModule } from "./stellar-freighter-module";

const wallet = new DirectFreighterModule();
const signers = [
  ["transaction", () => wallet.signTransaction("x", { address: CONNECTED })],
  ["auth entry", () => wallet.signAuthEntry("x", { address: CONNECTED })],
  ["message", () => wallet.signMessage("x", { address: CONNECTED })],
] as const;

describe.each(signers)("Freighter signs a %s", (_name, sign) => {
  it("refuses the signature of another account", async () => {
    signerAddress = OTHER;
    await expect(sign()).rejects.toMatchObject({
      name: "WalletAccountMismatchError",
      expectedAddress: CONNECTED,
      activeAddress: OTHER,
    });
  });

  it("returns the signature of the connected account", async () => {
    signerAddress = CONNECTED;
    await expect(sign()).resolves.toMatchObject({ signerAddress: CONNECTED });
  });

  it("accepts a wallet that does not name the signer", async () => {
    signerAddress = undefined;
    await expect(sign()).resolves.toBeDefined();
  });
});

it("refuses an answer of Freighter without a signed transaction", async () => {
  signedTxXdr = undefined;
  await expect(wallet.signTransaction("x")).rejects.toThrow(
    "returned from Freighter is undefined",
  );
});
