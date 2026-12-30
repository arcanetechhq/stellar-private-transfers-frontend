export function invoiceCreateProofMessage(input: {
  accountAddress: string;
  asset: string;
  amount: string;
  description: string;
  addressReveal: boolean;
  expiresInDays: number;
  time: string;
}): string {
  return [
    "invoice",
    input.accountAddress,
    input.asset,
    input.amount,
    input.description,
    input.addressReveal ? "reveal" : "hide",
    String(input.expiresInDays),
    input.time,
  ].join("\n");
}

export function invoiceSealedProofMessage(input: {
  accountAddress: string;
  asset: string;
  amountHash: string;
  descriptionHash: string;
  addressReveal: boolean;
  expiresInDays: number;
  time: string;
}): string {
  return [
    "invoice-sealed",
    input.accountAddress,
    input.asset,
    input.amountHash,
    input.descriptionHash,
    input.addressReveal ? "reveal" : "hide",
    String(input.expiresInDays),
    input.time,
  ].join("\n");
}
