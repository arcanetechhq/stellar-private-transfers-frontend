const expiryDate = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const expiryTime = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
});

export function formatInvoiceExpiry(expiresAt: string | undefined): string {
  if (!expiresAt) {
    return "";
  }
  const value = new Date(expiresAt);
  return expiryDate.format(value) + " · " + expiryTime.format(value);
}
