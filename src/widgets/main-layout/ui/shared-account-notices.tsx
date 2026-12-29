import React from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useGetAssetsQuery, type AssetDto } from "@/entities/asset";
import {
  describeAsset,
  sharedAccountPaths,
  useSharedAccountNews,
  useSharedAccounts,
  wasRemovedBy,
  type AccountRequest,
} from "@/features/shared-accounts";
import { formatStroops } from "@/shared/lib/stellar/format-stroops";

const START_LENGTH = 6;
const END_LENGTH = 4;

function moneyOf(
  { account, request }: AccountRequest,
  assets: readonly AssetDto[],
): { amount: string; recipient: string } | undefined {
  const { recipient, summary } = request;
  const asset = summary.asset && describeAsset(assets, summary.asset);
  if (!asset || !recipient) {
    return undefined;
  }
  return {
    amount: `${formatStroops(summary.amount)} ${
      asset.code
    }`,
    recipient:
      account.names[recipient] ??
      `${recipient.slice(0, START_LENGTH)}…${recipient.slice(-END_LENGTH)}`,
  };
}

function NoticeItem(properties: {
  item: AccountRequest;
  text: string;
  onOpen: () => void;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { item, text, onOpen } = properties;
  const { account, request } = item;
  const { data } = useGetAssetsQuery();
  const money = moneyOf(item, data ?? []);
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
        {money ? <span>{translate("notice.money", money)}</span> : undefined}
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
  const { wallet } = useSharedAccounts();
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
          text={
            wallet && wasRemovedBy(item.request, wallet)
              ? translate("notice.removed")
              : translate("notice.outcome", {
                  status: translate(`status.${item.request.status}`),
                })
          }
          onOpen={onOpen}
        />
      ))}
    </ul>
  );
}
