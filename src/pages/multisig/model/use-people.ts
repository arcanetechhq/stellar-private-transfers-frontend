import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { selectContacts } from "@/entities/contact";
import { selectWalletPublicKey } from "@/entities/wallet";
import { shortenStellarAddress } from "@/shared/lib/shorten-stellar-address";
import { useAppSelector } from "@/store";

export type People = {
  me: string;
  nameOf: (address: string) => string | undefined;
  labelOf: (address: string) => string;
};

type NamedAccount = Pick<SharedAccountView, "names">;

export function usePeople(account?: NamedAccount): People {
  const { t: translate } = useTranslation("multisig");
  const contacts = useAppSelector(selectContacts);
  const me = useAppSelector(selectWalletPublicKey) ?? "";
  const teamNames = account?.names;
  return useMemo(() => {
    const ownNames = new Map(
      contacts.map(({ stellarAddress, name }) => [stellarAddress, name]),
    );
    const nameOf = (address: string) =>
      ownNames.get(address) ?? teamNames?.[address];
    return {
      me,
      nameOf,
      labelOf: (address) =>
        address === me
          ? translate("you")
          : (nameOf(address) ?? shortenStellarAddress(address)),
    };
  }, [contacts, teamNames, me, translate]);
}
