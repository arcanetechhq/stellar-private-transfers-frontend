const AMOUNT_FRACTION_DIGITS = 2;

export function formatInvoiceAmount(amount: string): string {
  const [whole, fraction = ""] = amount.split(".");
  return (
    BigInt(whole || "0").toLocaleString("en-US") +
    "." +
    fraction.padEnd(AMOUNT_FRACTION_DIGITS, "0")
  );
}
