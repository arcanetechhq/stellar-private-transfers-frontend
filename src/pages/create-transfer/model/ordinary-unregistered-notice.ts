export function ordinaryUnregisteredNotice(): {
  title: string;
  description: string;
} {
  return {
    title: "Recipient is not registered",
    description:
      "You can still send privately. The recipient claims the funds after they register.",
  };
}

export function showsOrdinaryUnregisteredNotice(
  registryStatus: string,
): boolean {
  return registryStatus === "unregistered";
}
