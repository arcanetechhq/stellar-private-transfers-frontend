export type LinkGenerationForm = "transfer" | "withdrawal";

export function linkGenerationChoice(form: LinkGenerationForm): {
  shown: boolean;
  on: boolean;
} {
  if (form === "withdrawal") {
    return { shown: false, on: false };
  }
  return { shown: true, on: false };
}
