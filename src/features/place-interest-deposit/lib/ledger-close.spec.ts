import { ledgerCloseSeconds } from "./ledger-close-seconds";

const CLOSE_SECONDS = 1_735_689_600;
const CLOSE_UNITS = 1_735_689_600n;

describe("ledger close time", () => {
  it("uses the ledger close timestamp", () => {
    expect(ledgerCloseSeconds(String(CLOSE_SECONDS))).toBe(CLOSE_UNITS);
    expect(ledgerCloseSeconds(CLOSE_SECONDS)).toBe(CLOSE_UNITS);
  });
});
