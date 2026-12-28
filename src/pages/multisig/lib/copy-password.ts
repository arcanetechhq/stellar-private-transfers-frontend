const PASSWORD_LENGTH = 12;

export type CopyPassword = { first: string; second: string };

export function passwordIssue({
  first,
  second,
}: CopyPassword): string | undefined {
  if (first.length < PASSWORD_LENGTH) {
    return "copyPasswordShort";
  }
  return first === second ? undefined : "copyPasswordDifferent";
}
