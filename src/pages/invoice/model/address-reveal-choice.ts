export type AddressRevealChoice = {
  on: boolean;
  frozen: boolean;
};

export function initialAddressRevealChoice(): AddressRevealChoice {
  return { on: true, frozen: false };
}

export function setAddressRevealOn(
  current: AddressRevealChoice,
  on: boolean,
): AddressRevealChoice {
  if (current.frozen) {
    return current;
  }
  return { on, frozen: false };
}

export function freezeAddressRevealChoice(
  current: AddressRevealChoice,
): AddressRevealChoice {
  return { on: current.on, frozen: true };
}

export function nextAttemptAddressRevealChoice(): AddressRevealChoice {
  return initialAddressRevealChoice();
}

export function revealedAccountAddressForNote(input: {
  reveal: AddressRevealChoice;
  payerAccountAddress: string;
}): string | undefined {
  if (!input.reveal.on) {
    return undefined;
  }
  const address = input.payerAccountAddress.trim();
  return address.length > 0 ? address : undefined;
}
