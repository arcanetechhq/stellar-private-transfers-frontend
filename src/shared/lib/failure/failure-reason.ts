import { failureText } from "./failure-text";

const RULES = [
  ["wrongAccount", /wallet account changed/iu],
  [
    "declined",
    /(user|wallet) (rejected|declined|denied|cancell?ed|closed)|(rejected|declined|denied) by the user|\(code: -4\b|returned from freighter is undefined/iu,
  ],
  ["unconfirmed", /waited \d+ seconds for transaction|"status": ?"DUPLICATE"/iu],
  ["expired", /tx_?too_?late/iu],
  ["wrongSigner", /tx_?bad_?auth/iu],
  ["lowBalance", /tx_?insufficient_?balance|op_?underfunded/iu],
  ["busy", /tx_?bad_?seq|tx_?insufficient_?fee|try_again_later/iu],
  ["refused", /sending the transaction to the network failed/iu],
  ["notAccepted", /transaction simulation failed/iu],
  [
    "offline",
    /failed to fetch|fetch failed|networkerror|network ?error|load failed|err_network/iu,
  ],
] as const;

export type FailureReason = (typeof RULES)[number][0];

export function failureReason(failure: unknown): FailureReason | undefined {
  const text = failureText(failure);
  return RULES.find(([, pattern]) => pattern.test(text))?.[0];
}
