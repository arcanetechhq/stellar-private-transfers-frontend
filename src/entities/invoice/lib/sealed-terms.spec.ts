import { hashTerms, openTerms, sealTerms } from "./sealed-terms";

const SALT_BYTES = 32;
const PARTIES = { accountAddress: "GPAYEE", asset: "CASSET" };
const TERMS = { ...PARTIES, amount: "40.5", description: "Coffee" };

describe("sealed terms", () => {
  // NOTE: The server has the same vector. Both sides must hash an amount in the same way.
  it("hashes the amount as the server does", async () => {
    const { amountHash } = await hashTerms({
      ...TERMS,
      amountSalt: "0f".repeat(SALT_BYTES),
      descriptionSalt: "",
    });
    expect(amountHash).toBe(
      "f2cd475ed05ab58df3d9a410496b6e87c6364483c7027104c1c931602ec42a3e",
    );
  });

  it("gives equal invoices different keys, boxes and hashes", async () => {
    const first = await sealTerms(TERMS);
    const second = await sealTerms(TERMS);
    expect(first.key).not.toBe(second.key);
    expect(first.sealed.sealedTerms).not.toBe(second.sealed.sealedTerms);
    expect(first.sealed.amountHash).not.toBe(second.sealed.amountHash);
    expect(first.sealed.descriptionHash).not.toBe(
      second.sealed.descriptionHash,
    );
  });

  it("does not open a changed box", async () => {
    const { key, sealed } = await sealTerms(TERMS);
    const flipped = sealed.sealedTerms.startsWith("A") ? "B" : "A";
    const sealedTerms = flipped + sealed.sealedTerms.slice(1);
    await expect(
      openTerms({ ...PARTIES, ...sealed, sealedTerms }, key),
    ).resolves.toBe(undefined);
  });

  it("opens only for the payee and the asset it was sealed for", async () => {
    const { key, sealed } = await sealTerms(TERMS);
    await expect(
      openTerms({ ...PARTIES, ...sealed }, key),
    ).resolves.toMatchObject({ amount: TERMS.amount });
    await expect(
      openTerms({ ...PARTIES, ...sealed, accountAddress: "GOTHER" }, key),
    ).resolves.toBe(undefined);
    await expect(
      openTerms({ ...PARTIES, ...sealed, asset: "COTHER" }, key),
    ).resolves.toBe(undefined);
  });
});
