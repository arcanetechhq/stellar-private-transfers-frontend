import { Buffer } from "buffer";

const IV_BYTES = 12;

async function importKey(keyHex: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    Buffer.from(keyHex, "hex"),
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
}

type SealedContext = {
  keyHex: string;
  swapId: string;
  kind: "offer" | "acceptance";
};

function additionalData(context: SealedContext): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(
    `ArcanePrivateSwap/v1/${context.swapId}/${context.kind}`,
  );
}

export async function sealMessage(
  context: SealedContext,
  message: unknown,
): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const sealed = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: additionalData(context) },
    await importKey(context.keyHex),
    Buffer.from(JSON.stringify(message)),
  );
  return Buffer.concat([iv, Buffer.from(sealed)])
    .toString("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

export async function openMessage(
  context: SealedContext,
  sealed: string,
): Promise<unknown> {
  const bytes = Buffer.from(
    sealed.replaceAll("-", "+").replaceAll("_", "/"),
    "base64",
  );
  const opened = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: bytes.subarray(0, IV_BYTES),
      additionalData: additionalData(context),
    },
    await importKey(context.keyHex),
    bytes.subarray(IV_BYTES),
  );
  return JSON.parse(Buffer.from(opened).toString("utf8"));
}
