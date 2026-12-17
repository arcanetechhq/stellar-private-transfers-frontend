import {
  freezeAddressRevealChoice,
  initialAddressRevealChoice,
  nextAttemptAddressRevealChoice,
  revealedAccountAddressForNote,
  setAddressRevealOn,
} from "./address-reveal-choice";

const PAYER_ACCOUNT = "GPAYERACCOUNTADDRESS000000000000000000000000000000000000";

function expectAddressRevealStartsOn(): void {
  expect(initialAddressRevealChoice()).toEqual({ on: true, frozen: false });
}

function expectThePayerCanTurnRevealOffBeforePaying(): void {
  const next = setAddressRevealOn(initialAddressRevealChoice(), false);
  expect(next).toEqual({ on: false, frozen: false });
}

function expectTheNextAttemptStartsOnAgain(): void {
  const refused = setAddressRevealOn(initialAddressRevealChoice(), false);
  expect(nextAttemptAddressRevealChoice()).toEqual({ on: true, frozen: false });
  expect(refused.on).toBe(false);
}

function expectAFinishedPaymentFreezesTheRevealChoice(): void {
  const turnedOff = setAddressRevealOn(initialAddressRevealChoice(), false);
  const frozen = freezeAddressRevealChoice(turnedOff);
  expect(frozen).toEqual({ on: false, frozen: true });
  expect(setAddressRevealOn(frozen, true)).toEqual(frozen);
}

function expectRevealCarriesTheAccountAddressAndNotAPrivateAddress(): void {
  expect(
    revealedAccountAddressForNote({
      reveal: { on: true, frozen: false },
      payerAccountAddress: PAYER_ACCOUNT,
    }),
  ).toBe(PAYER_ACCOUNT);
  expect(
    revealedAccountAddressForNote({
      reveal: { on: false, frozen: false },
      payerAccountAddress: PAYER_ACCOUNT,
    }),
  ).toBeUndefined();
}

describe("address reveal on an invoice payment attempt", () => {
  it("starts on for each payment attempt", expectAddressRevealStartsOn);
  it(
    "lets the payer turn it off before Pay",
    expectThePayerCanTurnRevealOffBeforePaying,
  );
  it(
    "starts on again for the next attempt after a refusal",
    expectTheNextAttemptStartsOnAgain,
  );
  it(
    "freezes the choice once the payment exists",
    expectAFinishedPaymentFreezesTheRevealChoice,
  );
  it(
    "carries the payer account address and not a private address",
    expectRevealCarriesTheAccountAddressAndNotAPrivateAddress,
  );
});
