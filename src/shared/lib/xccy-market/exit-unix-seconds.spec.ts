import { exitUnixSeconds } from "./exit-unix-seconds";

const EXIT = 1_796_124_841n;
const WAD_BASE = 10n;
const WAD_EXPONENT = 18n;
const WAD = WAD_BASE ** WAD_EXPONENT;

describe("exit unix seconds", () => {
  it("keeps a plain unix time", () => {
    expect(exitUnixSeconds(EXIT.toString())).toBe(EXIT);
  });

  it("divides a timestamp wad down to unix seconds", () => {
    expect(exitUnixSeconds((EXIT * WAD).toString())).toBe(EXIT);
  });

  it("ignores a blank or non-numeric time", () => {
    expect(exitUnixSeconds("")).toBeUndefined();
    expect(exitUnixSeconds("soon")).toBeUndefined();
  });
});
