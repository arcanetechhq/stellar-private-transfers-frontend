export function paymentAppOrigin(): string {
  if (globalThis.location === undefined) {
    return "";
  }
  return globalThis.location.origin;
}

export function paymentLinkToPassOn(input: {
  origin: string;
  linkId: string;
}): string {
  const origin = input.origin.replace(/\/$/u, "");
  return `${origin}/payment-links/${input.linkId}`;
}

export function paymentLinkTransferFields(linkGeneration: boolean): {
  paymentLinkTransfer?: true;
} {
  if (!linkGeneration) {
    return {};
  }
  return { paymentLinkTransfer: true };
}
