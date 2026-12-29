export function saveTextFile(
  name: string,
  content: { text: string; type: string },
): void {
  const url = URL.createObjectURL(
    new Blob([content.text], { type: content.type }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export function fileNameOf(name: string): string {
  return (
    name
      .trim()
      .replaceAll(/[^\p{L}\p{N}]+/gu, "-")
      .replaceAll(/^-|-$/gu, "") || "account"
  );
}
