import { failureMessage, knownFailureMessage } from "./failure-message";
import { failureReason } from "./failure-reason";
import { failureText } from "./failure-text";
import {
  createFailureReporter,
  type FailureReport,
} from "./create-failure-reporter";
import { errorReportUrl } from "./error-report-url";
import { redactSecrets } from "./redact-secrets";
import texts from "../../config/locales/en/failures.json";

const MAX_REPORTS = 50;
const KEY_PAIRS = 22;
const HASH = "539e204e90cb6a8408c090daf275a30f9b357d520f74e412aa27b8cd1bd64a28";
const ACCOUNT = "GB2MXQ5LTHBXO3PZ5QJ7W2KDXUPZ3XQ5LTHBXO3PZ5QJ7W2KDXUPZYV3";

function sendFailure(result: string, status = "ERROR"): Error {
  const answer = {
    status,
    hash: HASH,
    latestLedger: 6_503_433,
    errorResult: { fee_charged: "448330", result, ext: "v0" },
  };
  return new Error(
    `Sending the transaction to the network failed!\n${JSON.stringify(answer, undefined, 2)}`,
  );
}

function reporter() {
  const sent: FailureReport[] = [];
  const clock = { now: 0 };
  const report = createFailureReporter({
    version: "abc1234",
    visit: "visit",
    now: () => clock.now,
    send: (item) => sent.push(item),
  });
  return { sent, clock, report };
}

describe("the reason of a failure", () => {
  it.each([
    [sendFailure("tx_bad_auth"), "wrongSigner"],
    [new Error("Wallet account changed"), "wrongAccount"],
    [sendFailure("tx_too_late"), "expired"],
    [sendFailure("tx_bad_seq"), "busy"],
    [sendFailure("tx_insufficient_balance"), "lowBalance"],
    [sendFailure("tx_internal_error"), "refused"],
    [sendFailure("", "DUPLICATE"), "unconfirmed"],
    [{ code: -4, message: "The user rejected this request." }, "declined"],
    [
      { code: "user_rejected", message: "Wallet rejected the transaction." },
      "declined",
    ],
    [
      new Error("signedTxXdr returned from Freighter is undefined."),
      "declined",
    ],
    [
      new Error("Waited 300 seconds for transaction to complete, but it did not."),
      "unconfirmed",
    ],
    [
      new Error('Transaction simulation failed: "HostError: Error(Contract, #7)"'),
      "notAccepted",
    ],
    [new TypeError("Failed to fetch"), "offline"],
    [new Error("Private address required"), undefined],
  ])("is found in %p", (failure, reason) => {
    expect(failureReason(failure)).toBe(reason);
  });

  it("is found in the cause of a failure", () => {
    const failure = new Error("Setup failed", {
      cause: sendFailure("tx_too_late"),
    });
    expect(failureReason(failure)).toBe("expired");
  });
});

describe("the message on the screen", () => {
  it("replaces the answer of the network", () => {
    expect(failureMessage(sendFailure("tx_bad_auth"), "")).toBe(
      texts.wrongSigner,
    );
  });

  it("keeps an unknown message and has a fallback", () => {
    expect(failureMessage(new Error("Private address required"), "Failed")).toBe(
      "Private address required",
    );
    expect(failureMessage({}, "Failed")).toBe("Failed");
  });

  it("is not explained twice", () => {
    for (const text of Object.values(texts)) {
      expect(knownFailureMessage(text)).toBeUndefined();
    }
  });
});

describe("redactSecrets", () => {
  it("hides hashes, addresses and numbers and keeps the code of the network", () => {
    const text = redactSecrets(failureText(sendFailure("tx_bad_auth")));
    expect(text).toContain("tx_bad_auth");
    expect(text).not.toMatch(/539e|6503433|448330/u);
  });

  it.each([
    [`owner ${ACCOUNT}`, "owner [hidden]"],
    [`scalar 0x1f`, "scalar [hidden]"],
    [`key ${"aB".repeat(KEY_PAIRS)}`, "key [hidden]"],
    [`hash ${"ab".repeat(KEY_PAIRS)}`, "hash [hidden]"],
    ["signature q83vEjRWeJCrze8SNFZ4kA==", "signature [hidden]"],
    ["amount 12.5 of 1,000 XLM", "amount [number] of [number] XLM"],
    ["amount 100", "amount [number]"],
    ["https://stand.example/pay?secret=abc", "https://stand.example/pay?[hidden]"],
    ["https://stand.example/pay#key=abc", "https://stand.example/pay#[hidden]"],
  ])("hides the private part of %p", (text, expected) => {
    expect(redactSecrets(text)).toBe(expected);
  });

  it.each([
    "HostError: Error(Contract, #12)",
    "SharedAccountError: The balance is too low (code: not_enough_money)",
    "WalletAccountMismatchError: Wallet account changed",
    "KYT inspect answered (status: 502)",
    "The user rejected this request. (code: -4)",
    "private_address_owner_unresolved",
  ])("keeps %p", (text) => {
    expect(redactSecrets(text)).toBe(text);
  });
});

describe("the reporter", () => {
  it("sends the step, the reason, the redacted text and the build", () => {
    const { sent, report } = reporter();
    report("deposit", new Error("Deposit 5 failed"));
    expect(sent).toEqual([
      {
        step: "deposit",
        reason: "unknown",
        text: "Deposit [number] failed",
        version: "abc1234",
        visit: "visit",
      },
    ]);
  });

  it("sends the original failure behind the message of the screen", () => {
    const { sent, report } = reporter();
    report("deposit", new Error(texts.wrongSigner, { cause: [sendFailure("tx_bad_auth")] }));
    expect(sent[0]).toMatchObject({ reason: "wrongSigner" });
    expect(sent[0].text).toContain("tx_bad_auth");
  });

  it("sends one failure once and a repeated one after a pause", () => {
    const { sent, clock, report } = reporter();
    const failure = new Error("Failed");
    report("register", failure);
    report("setup", failure);
    report("register", new Error("Failed"));
    expect(sent).toHaveLength(1);
    clock.now = 60_000;
    report("register", new Error("Failed"));
    expect(sent).toHaveLength(2);
  });

  it("stops after many failures", () => {
    const { sent, report } = reporter();
    for (let index = 0; index < MAX_REPORTS * 2; index += 1) {
      report("page", new Error("x".repeat(index)));
    }
    expect(sent).toHaveLength(MAX_REPORTS);
  });
});

describe("the address for reports", () => {
  const url = "https://stand.example/api/app-errors";
  const testnet = "Test SDF Network ; September 2015";
  const mainnet = "Public Global Stellar Network ; September 2015";

  it.each([
    [url, testnet, url],
    [url, undefined, url],
    [url, mainnet, undefined],
    [undefined, testnet, undefined],
  ])("for %p on %p is %p", (address, networkPassphrase, expected) => {
    expect(errorReportUrl({ url: address, networkPassphrase })).toBe(expected);
  });
});
