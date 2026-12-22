import type { CoinWithMetadata } from "./coin";
import { selectFirstPrivateAddressWithFinalizedCoins } from "./coin-slice";

function stateWith(...privateAddresses: string[]) {
  return {
    coin: {
      items: privateAddresses.map(
        (privateAddress) =>
          ({ privateAddress, status: "finalized" }) as CoinWithMetadata,
      ),
    },
  };
}

describe("selectFirstPrivateAddressWithFinalizedCoins", () => {
  it("skips a recipient's address when the whole balance was sent", () => {
    const state = stateWith("stpl1recipient");
    expect(
      selectFirstPrivateAddressWithFinalizedCoins(state, ["stpl1own"]),
    ).toBeUndefined();
  });

  it("finds the wallet's own address behind a recipient's", () => {
    const state = stateWith("stpl1recipient", "stpl1own");
    expect(
      selectFirstPrivateAddressWithFinalizedCoins(state, ["stpl1own"]),
    ).toBe("stpl1own");
  });
});
