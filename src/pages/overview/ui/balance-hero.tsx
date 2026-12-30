import React, { useState } from "react";
import "@/shared/ui/balance-card/balance-card.css";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import {
  Loader2,
  ArrowUpFromLine,
  UserPlus,
  EyeOff,
  ArrowDownIcon,
  ArrowUpRight,
  Link2,
} from "lucide-react";
import { useWalletPrivateAddress } from "@/features/register-private-address";

type ActionButtonVariant = "primary" | "outline";

interface ActionButtonProperties {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  variant: ActionButtonVariant;
  testId?: string;
}

function ActionButton(properties: ActionButtonProperties) {
  const { to, label, icon: Icon, variant, testId } = properties;

  return (
    <Link className="min-w-0" to={to}>
      <button
        type="button"
        className="balance-card__action-button"
        data-testid={testId}
        data-variant={variant}
      >
        <Icon />
        <span>{label}</span>
      </button>
    </Link>
  );
}

interface RegisterAccountButtonProperties {
  label: string;
  disabled: boolean;
  isLoading: boolean;
  onClick: () => void;
}

function RegisterAccountButton({
  label,
  disabled,
  isLoading,
  onClick,
}: RegisterAccountButtonProperties) {
  return (
    <button
      type="button"
      data-testid="register-private-address-open"
      disabled={disabled}
      className="balance-card__action-button"
      data-variant="primary"
      onClick={onClick}
    >
      {isLoading ? <Loader2 className="animate-spin" /> : <UserPlus />}
      <span>{label}</span>
    </button>
  );
}

function BalanceAmount({ value }: { value: string }) {
  const match = value.match(/^(.*?)(\.\d{2})$/);

  if (!match) {
    return <>{value}</>;
  }

  return (
    <>
      {match[1]}
      <span className="balance-card__amount-cents">{match[2]}</span>
    </>
  );
}

interface BalanceVisibilityActionsProperties {
  hidden: boolean;
  onToggleHidden: () => void;
  showBalanceLabel: string;
  hideBalanceLabel: string;
}

function BalanceVisibilityActions({
  hidden,
  onToggleHidden,
  showBalanceLabel,
  hideBalanceLabel,
}: BalanceVisibilityActionsProperties) {
  return (
    <span className="balance-card__visibility-actions">
      <button
        type="button"
        aria-label={hidden ? showBalanceLabel : hideBalanceLabel}
        title={hidden ? showBalanceLabel : hideBalanceLabel}
        className="balance-card__icon-button"
        data-active={hidden}
        onClick={onToggleHidden}
      >
        <EyeOff />
      </button>
    </span>
  );
}

function BalanceHeroActions(properties: {
  actionsEnabled: boolean;
  registerLabel: string;
  canOpenRegistryRegistration: boolean;
  isRegistryChecking: boolean;
  openRegistryRegistrationModal: () => void;
  depositLabel: string;
  sendLabel: string;
  requestLabel: string;
  withdrawLabel: string;
}): React.JSX.Element {
  if (!properties.actionsEnabled) {
    return (
      <div className="balance-card__actions" data-count="1">
        <RegisterAccountButton
          label={properties.registerLabel}
          disabled={!properties.canOpenRegistryRegistration}
          isLoading={properties.isRegistryChecking}
          onClick={properties.openRegistryRegistrationModal}
        />
      </div>
    );
  }
  return (
    <div className="balance-card__actions" data-count="4">
      <ActionButton
        to="/deposit"
        label={properties.depositLabel}
        icon={ArrowDownIcon}
        variant="primary"
        testId="open-deposit"
      />
      <ActionButton
        to="/create-transfer"
        label={properties.sendLabel}
        icon={ArrowUpRight}
        variant="outline"
        testId="open-transfer"
      />
      <ActionButton
        to="/payment-links"
        label={properties.requestLabel}
        icon={Link2}
        variant="outline"
        testId="open-payment-links"
      />
      <ActionButton
        to="/withdraw"
        label={properties.withdrawLabel}
        icon={ArrowUpFromLine}
        variant="outline"
        testId="open-withdraw"
      />
    </div>
  );
}

interface BalanceHeroProperties {
  balance: string;
  assetCount: number;
}

export function BalanceHero(properties: BalanceHeroProperties) {
  const { balance } = properties;
  const { t: translateOverview } = useTranslation("overview");
  const [hidden, setHidden] = useState(false);
  const {
    actionsEnabled,
    isRegistryLoading,
    registryStatus,
    canOpenRegistryRegistration,
    openRegistryRegistrationModal,
  } = useWalletPrivateAddress();
  const isRegistryChecking = isRegistryLoading || registryStatus === "checking";

  return (
    <section className="balance-card ui-card w-full shrink-0">
      <div className="balance-card__summary">
        <p className="balance-card__label">
          {translateOverview("totalBalance")}
        </p>
        <div className="balance-card__amount-row">
          <h2 className="balance-card__amount">
            {hidden ? (
              "********"
            ) : (
              <>
                $<BalanceAmount value={balance} />
              </>
            )}
          </h2>
          <BalanceVisibilityActions
            hidden={hidden}
            onToggleHidden={() => {
              setHidden((current) => !current);
            }}
            showBalanceLabel={translateOverview("showBalance")}
            hideBalanceLabel={translateOverview("hideBalance")}
          />
        </div>
      </div>
      <BalanceHeroActions
        actionsEnabled={actionsEnabled}
        registerLabel={translateOverview("registerAccount")}
        canOpenRegistryRegistration={canOpenRegistryRegistration}
        isRegistryChecking={isRegistryChecking}
        openRegistryRegistrationModal={openRegistryRegistrationModal}
        depositLabel={translateOverview("deposit")}
        sendLabel={translateOverview("privateSend")}
        requestLabel={translateOverview("request")}
        withdrawLabel={translateOverview("withdraw")}
      />
    </section>
  );
}
