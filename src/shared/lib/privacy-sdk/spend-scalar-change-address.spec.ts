jest.mock("@arcanetech/stellar-privacy-pool-zk-sdk", () => ({
  encodeStealthAddress: (decoded: { x: string; y: string }) =>
    `encoded:${decoded.x}:${decoded.y}`,
}));

import {
  changeAddressForSpendScalar,
  withSpendScalarChangeRecipient,
} from "./spend-scalar-change-address.js";

const COORDINATE_BYTES = 32;
const SPEND_SCALAR = "ab".repeat(COORDINATE_BYTES);
const REQUESTED_CHANGE = "stpl1requestedchangeaddress";
const POINT_X = "11".repeat(COORDINATE_BYTES);
const POINT_Y = "22".repeat(COORDINATE_BYTES);
const ENCODED_POINT = `encoded:${POINT_X}:${POINT_Y}`;

const sdk = {
  ecdhEphemeralPublicKeyFromScalarHex: () => ({
    x: POINT_X,
    y: POINT_Y,
  }),
};

describe("spend scalar change address", () => {
  it("encodes the spend scalar public key as the change address", () => {
    expect(changeAddressForSpendScalar(sdk, SPEND_SCALAR)).toBe(ENCODED_POINT);
  });

  it("replaces a requested change recipient with the spend scalar address", () => {
    const prepared = withSpendScalarChangeRecipient(sdk, {
      privKeyScalarHex: SPEND_SCALAR,
      changePrivateAddressStpl1: REQUESTED_CHANGE,
      amount: 1,
    });
    expect(prepared.amount).toBe(1);
    expect(prepared.changePrivateAddressStpl1).toBe(ENCODED_POINT);
  });

  it("leaves a full withdrawal unchanged", () => {
    const prepared = {
      privKeyScalarHex: SPEND_SCALAR,
      changePrivateAddressStpl1: undefined,
    };
    expect(withSpendScalarChangeRecipient(sdk, prepared)).toBe(prepared);
  });
});
