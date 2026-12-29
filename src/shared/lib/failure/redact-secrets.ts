const HIDDEN = "[hidden]";
const HIDDEN_NUMBER = "[number]";
const LONG_TOKEN = /[\w+/=-]{16,}/gu;
const KEY_WITHOUT_DIGITS_LENGTH = 32;
const HEX_LITERAL = /\b0x[\da-f]+/giu;
const QUERY = /(?<=[\w/])([?#])[^\s"'<>]+/gu;
const NUMBER = /(?<![\p{L}_\d])(?:\d[\d.,_ ]*\d|\d)/gu;
const CODE_BEFORE =
  /(?:Contract, #|\b(?:HTTP|status|statusCode|code)["']?[:=]? ?["']?-?)$/iu;
const CODE = /^\d{1,3}$/u;
const LOOK_BACK = 20;

function canBeSecret(token: string): boolean {
  if (/\d/u.test(token)) {
    return true;
  }
  return (
    token.length >= KEY_WITHOUT_DIGITS_LENGTH &&
    /[A-Z]|^[a-f]+$/u.test(token)
  );
}

export function redactSecrets(text: string): string {
  const withoutKeys = text
    .replaceAll(QUERY, `$1${HIDDEN}`)
    .replaceAll(LONG_TOKEN, (token) => (canBeSecret(token) ? HIDDEN : token))
    .replaceAll(HEX_LITERAL, HIDDEN);
  return withoutKeys.replaceAll(NUMBER, (number: string, at: number) => {
    const before = withoutKeys.slice(Math.max(0, at - LOOK_BACK), at);
    return CODE.test(number) && CODE_BEFORE.test(before)
      ? number
      : HIDDEN_NUMBER;
  });
}
