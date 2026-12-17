import { ordinaryUnregisteredNotice } from "./ordinary-unregistered-notice";

export function transferFormNotice(input: {
  linkGeneration: boolean;
  registryStatus: string;
}): { title: string; description: string } | undefined {
  if (input.registryStatus !== "unregistered") {
    return undefined;
  }
  if (!input.linkGeneration) {
    return ordinaryUnregisteredNotice();
  }
  return {
    title: "The transfer will be public",
    description:
      "This account address has no private address. The payment link keeps an escrow note.",
  };
}
