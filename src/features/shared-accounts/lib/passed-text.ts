import { sharedAccountPaths } from "./shared-account-paths";

const LONGEST_LINK = 4000;
const LARGEST_FILE_BYTES = 4_000_000;

export function passedLink(origin: string, text: string): string | undefined {
  const link = `${origin}${sharedAccountPaths.open}#${text}`;
  return link.length > LONGEST_LINK ? undefined : link;
}

export function passedTextOf(input: string): string {
  const text = input.trim();
  return text.slice(text.indexOf("#") + 1);
}

export async function readPassedFile(file: File): Promise<string> {
  return file.size > LARGEST_FILE_BYTES ? "" : passedTextOf(await file.text());
}
