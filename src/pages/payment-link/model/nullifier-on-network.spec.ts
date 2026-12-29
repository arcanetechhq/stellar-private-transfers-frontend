import { nullifierOnNetwork } from "./nullifier-on-network";

describe("Seam: nullifier presence on the network", () => {
  it("reports the stored nullifier when the network has it", async () => {
    const present = await nullifierOnNetwork({
      nullifier: "9001",
      commitment: "ab",
      walletPublicKey: "GSENDER",
      privKeyScalarHex: "aa",
      check: async (query) => {
        expect(query).toEqual({
          nullifier: "9001",
          commitment: "ab",
          walletPublicKey: "GSENDER",
          privKeyScalarHex: "aa",
        });
        return { spent: true };
      },
    });

    expect(present).toBe(true);
  });

  it("reports the nullifier is not on the network when this client cannot check", async () => {
    const present = await nullifierOnNetwork({
      nullifier: "9001",
      commitment: "ab",
      walletPublicKey: "GSENDER",
      privKeyScalarHex: undefined,
      check: async () => ({ spent: true }),
    });

    expect(present).toBe(false);
  });
});
