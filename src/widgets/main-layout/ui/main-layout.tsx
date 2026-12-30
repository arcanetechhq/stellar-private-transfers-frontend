import { Outlet } from "react-router";
import React from "react";
import "./sidebar.css";
import "./header-faucet.css";
import { useAppSelector } from "@/store";
import {
  selectIsWalletConnected,
  selectIsWalletKitLoaded,
} from "@/entities/wallet";
import { StellarWalletModalProvider } from "@/features/stellar-wallet-connect";
import {
  WalletOnboardingProvider,
  useWalletOnboarding,
} from "@/features/wallet-onboarding";
import { ConnectWalletScreen } from "@/widgets/connect-wallet-guard";
import { MainLayoutHeader } from "./main-layout-header";
import { MainLayoutSidebar } from "./main-layout-sidebar";
import {
  EnsureMissingPrivateAddressScalars,
  PollAllAssetDeliveries,
} from "@/features/poll-coin-deliveries";
import { PollPendingDeposits } from "@/features/poll-deposit";
import { CreateNeededPaymentLinks } from "@/features/needed-payment-link";
import {
  useSharedAccountLink,
  useSharedAccountsConnection,
} from "@/features/shared-accounts";
import { ResumePendingPrivateOperations } from "@/features/submit-private-operation";
import { isNoSidebarRoute } from "@/widgets/settings-layout";
import { useMainLayoutModel } from "../lib/use-main-layout-model";
import { useMainLayoutSidebarState } from "../lib/use-main-layout-sidebar-state";

function isPublicReadableRoute(pathname: string): boolean {
  if (pathname.startsWith("/payment-links/")) {
    return true;
  }
  return pathname.startsWith("/pay/");
}

export function MainLayout() {
  return (
    <StellarWalletModalProvider>
      <WalletOnboardingProvider>
        <MainLayoutBody />
      </WalletOnboardingProvider>
    </StellarWalletModalProvider>
  );
}

function MainLayoutBody() {
  const model = useMainLayoutModel();
  const sidebar = useMainLayoutSidebarState();
  const noSidebarRouteActive = isNoSidebarRoute(model.location.pathname);
  const isWalletConnected = useAppSelector(selectIsWalletConnected);
  const isWalletKitLoaded = useAppSelector(selectIsWalletKitLoaded);
  const { shouldShowMainApp } = useWalletOnboarding();
  useSharedAccountsConnection();
  useSharedAccountLink();

  const showMainApp =
    (isWalletConnected && shouldShowMainApp) ||
    isPublicReadableRoute(model.location.pathname);

  return (
    <>
      {showMainApp ? (
        <div className="app-shell h-screen">
          <div
            className="app-frame"
            data-sidebar-collapsed={
              sidebar.isNarrowViewport || sidebar.collapsed ? "true" : undefined
            }
            data-no-sidebar={noSidebarRouteActive ? "true" : undefined}
          >
            {noSidebarRouteActive ? undefined : (
              <MainLayoutSidebar
                navigation={model.navigation}
                bottomNavigation={model.bottomNavigation}
                pathname={model.location.pathname}
                translate={model.translate}
                collapsed={sidebar.collapsed}
                isNarrowViewport={sidebar.isNarrowViewport}
                onToggleCollapsed={sidebar.toggleCollapsed}
                onMouseEnter={sidebar.handleSidebarMouseEnter}
                onMouseLeave={sidebar.handleSidebarMouseLeave}
              />
            )}

            <div className="workspace">
              <MainLayoutHeader
                translate={model.translate}
                pageHeader={model.pageHeader}
                languageOpen={model.languageOpen}
                setLanguageOpen={model.setLanguageOpen}
                faucetOpen={model.faucetOpen}
                setFaucetOpen={model.setFaucetOpen}
                notificationsOpen={model.notificationsOpen}
                setNotificationsOpen={model.setNotificationsOpen}
                walletOpen={model.walletOpen}
                setWalletOpen={model.setWalletOpen}
              />

              <main ref={model.mainReference}>
                <Outlet
                  key={`${model.location.pathname}:${model.location.key}`}
                />
              </main>
            </div>
          </div>

          <EnsureMissingPrivateAddressScalars />
          <PollAllAssetDeliveries />
          <PollPendingDeposits />
          <ResumePendingPrivateOperations />
          <CreateNeededPaymentLinks />
        </div>
      ) : (
        <ConnectWalletScreen walletKitLoaded={isWalletKitLoaded} />
      )}
    </>
  );
}
