const DETAIL_FIELDS = [
  "code",
  "stage",
  "reason",
  "reasonCode",
  "outcome",
  "publicReason",
  "status",
] as const;
const MAX_CAUSES = 4;

function ownText(failure: object): string {
  const fields = failure as Record<string, unknown>;
  const name = failure instanceof Error ? failure.name : "";
  const message = typeof fields.message === "string" ? fields.message : "";
  const details = DETAIL_FIELDS.flatMap((field) => {
    const value = fields[field];
    return typeof value === "string" || typeof value === "number"
      ? [`${field}: ${value}`]
      : [];
  });
  return [
    [name === "Error" ? "" : name, message].filter(Boolean).join(": "),
    details.length > 0 ? `(${details.join(", ")})` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

function causesOf(failure: unknown): readonly unknown[] {
  if (Array.isArray(failure)) {
    return failure;
  }
  return failure instanceof Error && failure.cause !== undefined
    ? [failure.cause]
    : [];
}

function textOf(failure: unknown): string {
  if (Array.isArray(failure) || failure === null || failure === undefined) {
    return "";
  }
  return typeof failure === "object" ? ownText(failure) : String(failure);
}

export function failureText(failure: unknown): string {
  const texts: string[] = [];
  let level: readonly unknown[] = [failure];
  for (let depth = 0; depth <= MAX_CAUSES && level.length > 0; depth += 1) {
    for (const item of level) {
      const text = textOf(item);
      if (text && !texts.includes(text)) {
        texts.push(text);
      }
    }
    level = level.flatMap((item) => causesOf(item));
  }
  return texts.join(" <- ");
}
