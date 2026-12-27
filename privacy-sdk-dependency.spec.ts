import { readFileSync } from "node:fs";
import path from "node:path";

const packageJson = JSON.parse(
  readFileSync(path.join(process.cwd(), "package.json"), "utf8"),
) as {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

describe("privacy SDK dependency range", () => {
  it("depends on privacy-sdk-stellar 0.10.0 so install pulls zk-sdk 0.17.0", () => {
    expect(packageJson.dependencies?.["@arcanetech/privacy-sdk-stellar"]).toBe(
      "0.10.0",
    );
  });

  it("depends on the published Blend and xccy packages", () => {
    expect(packageJson.dependencies?.["@arcanetech/privacy-sdk-blend"]).toBe(
      "0.1.6",
    );
    expect(packageJson.dependencies?.["@arcanetech/privacy-sdk-xccy"]).toBe(
      "0.1.6",
    );
  });

  it("depends on the 0.x privacy SDK packages published with stellar 0.10.0", () => {
    expect(packageJson.dependencies?.["@arcanetech/privacy-sdk-core"]).toBe(
      "0.5.0",
    );
    expect(packageJson.dependencies?.["@arcanetech/privacy-sdk-relay"]).toBe(
      "0.3.0",
    );
    expect(
      packageJson.dependencies?.["@arcanetech/privacy-sdk-state-redux"],
    ).toBe("0.2.5");
  });

  it("keeps data-layer on 1.x because that package has no 0.x release", () => {
    expect(
      packageJson.dependencies?.["@arcanetech/privacy-sdk-data-layer"],
    ).toBe("^1.0.0");
  });

  it("does not declare a direct dependency on the zk SDK", () => {
    expect(
      packageJson.dependencies?.["@arcanetech/stellar-privacy-pool-zk-sdk"],
    ).toBeUndefined();
    expect(
      packageJson.devDependencies?.["@arcanetech/stellar-privacy-pool-zk-sdk"],
    ).toBeUndefined();
  });
});
