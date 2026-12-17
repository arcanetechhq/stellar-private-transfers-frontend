import { ordinaryUnregisteredNotice } from "@/pages/create-transfer/model/ordinary-unregistered-notice";

export function invoicePayNotice(input: {
  payeeRegistryStatus: string;
}): { title: string; description: string } | undefined {
  if (input.payeeRegistryStatus !== "unregistered") {
    return undefined;
  }
  return ordinaryUnregisteredNotice();
}
