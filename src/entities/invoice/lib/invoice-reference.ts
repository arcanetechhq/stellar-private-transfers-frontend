const REFERENCE_LENGTH = 9;

export function invoiceReference(id: string): string {
  return id.slice(0, REFERENCE_LENGTH).toUpperCase();
}
