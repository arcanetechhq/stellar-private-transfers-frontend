import { parseReceiptJson } from "./parse-receipt-json";

describe("parseReceiptJson", () => {
  it("parses a receipt object", () => {
    expect(parseReceiptJson('{"version":1,"scope":"app:pool"}')).toEqual({
      version: 1,
      scope: "app:pool",
    });
  });

  it("rejects duplicate keys", () => {
    expect(() => parseReceiptJson('{"scope":"a","scope":"b"}')).toThrow(
      /Duplicate/,
    );
  });
});
