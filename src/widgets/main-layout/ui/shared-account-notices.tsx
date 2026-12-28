import React from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import {
  sharedAccountPaths,
  useSharedAccountNews,
  type AccountRequest,
} from "@/features/shared-accounts";

function NoticeItem(properties: {
  item: AccountRequest;
  text: string;
  onOpen: () => void;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { item, text, onOpen } = properties;
  const { account, request } = item;
  return (
    <li>
      <Link
        className="notification-menu__item"
        to={sharedAccountPaths.request(account.id, request.id)}
        onClick={onOpen}
      >
        <span>
          {translate(`kind.${request.kind}`)} · <bdi>{account.name}</bdi>
        </span>
        <small>{text}</small>
      </Link>
    </li>
  );
}

export function SharedAccountNotices({
  onOpen,
}: {
  onOpen: () => void;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { waiting, outcomes } = useSharedAccountNews();
  return (
    <ul className="notification-menu__list">
      {waiting.map((item) => (
        <NoticeItem
          key={item.request.id}
          item={item}
          text={translate("yourRequests")}
          onOpen={onOpen}
        />
      ))}
      {outcomes.map((item) => (
        <NoticeItem
          key={item.request.id}
          item={item}
          text={translate("notice.outcome", {
            status: translate(`status.${item.request.status}`),
          })}
          onOpen={onOpen}
        />
      ))}
    </ul>
  );
}
