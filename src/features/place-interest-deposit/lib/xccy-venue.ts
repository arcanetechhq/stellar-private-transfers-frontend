export type XccyVenue = "blend" | "alula" | "xoxno";

export function xccyVenue(input: {
  poolReadable: boolean;
  accountReadable: boolean;
}): XccyVenue {
  if (input.poolReadable) {
    return "blend";
  }
  if (input.accountReadable) {
    return "xoxno";
  }
  return "alula";
}
