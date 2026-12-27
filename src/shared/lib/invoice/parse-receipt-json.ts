function endQuote(input: string, start: number): number {
  for (let index = start + 1; index < input.length; index += 1) {
    if (input[index] === '"') {
      return index;
    }
    if (input[index] === "\\") {
      index += 1;
    }
  }
  throw new SyntaxError("Unclosed JSON string");
}

function rememberName(fields: Set<string> | undefined, token: string): void {
  const name = JSON.parse(token) as string;
  if (!fields || fields.has(name)) {
    throw new SyntaxError("Duplicate or misplaced receipt field");
  }
  fields.add(name);
}

function skipWhitespace(input: string, start: number): number {
  let next = start;
  while (next < input.length && " \r\n\t".includes(input[next] ?? "")) {
    next += 1;
  }
  return next;
}

export function parseReceiptJson(input: string): unknown {
  const objects: Array<Set<string>> = [];
  let index = 0;
  while (index < input.length) {
    const character = input[index];
    index += 1;
    if (character === "{") {
      objects.push(new Set());
    }
    if (character === "}") {
      objects.pop();
    }
    if (character !== '"') {
      continue;
    }
    const end = endQuote(input, index - 1);
    const next = skipWhitespace(input, end + 1);
    if (input[next] === ":") {
      rememberName(objects.at(-1), input.slice(index - 1, end + 1));
    }
    index = end + 1;
  }
  return JSON.parse(input) as unknown;
}
