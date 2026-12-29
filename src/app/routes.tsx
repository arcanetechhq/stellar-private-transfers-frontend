import React from "react";
import { Navigate, createBrowserRouter } from "react-router";
import { MainLayout } from "@/widgets/main-layout";
import { Overview } from "@/pages/overview";
import { CreateTransfer } from "@/pages/create-transfer";
import { CreateDeposit } from "@/pages/create-deposit";
import { CreateWithdrawal } from "@/pages/create-withdrawal";
import { TransferSuccess } from "@/pages/transfer-success";
import {
  InvoiceCheckoutPage,
  InvoiceConfirmPage,
  PaymentLinksPage,
} from "@/pages/invoice";
import { TransactionsPage } from "@/pages/transactions";
import { Contacts, AddContactPage, EditContactPage } from "@/pages/contacts";
import { About } from "@/pages/about";
import { PrivacyPolicy } from "@/pages/privacy-policy";
import { NotFound } from "@/pages/not-found";
import { PaymentLinkPage } from "@/pages/payment-link";
import { PlaceProtocols } from "@/pages/place";
import { PlaceBlend } from "@/pages/place-blend";
import { PlaceXccy } from "@/pages/place-xccy";
import { PlacePositions } from "@/pages/place-positions";
import {
  SettingsApiKeys,
  SettingsGeneral,
  SettingsNotifications,
} from "@/pages/settings";
import {
  MultisigAccountPage,
  MultisigAllPage,
  MultisigChangePage,
  MultisigCreatePage,
  MultisigHomePage,
  MultisigLayout,
  MultisigMembersPage,
  MultisigOpenPage,
  MultisigProposePage,
  MultisigReceivePage,
  MultisigRequestPage,
  MultisigTransferPage,
  MultisigWithdrawPage,
} from "@/pages/multisig";
import { SettingsLayout } from "@/widgets/settings-layout";
import { PublicPaymentLayout } from "./public-payment-layout";

export const router = createBrowserRouter([
  {
    Component: PublicPaymentLayout,
    children: [{ path: "/pay/:invoiceId", Component: InvoiceCheckoutPage }],
  },
  {
    path: "/",
    Component: MainLayout,
    children: [
      { index: true, Component: Overview },
      { path: "create-transfer", Component: CreateTransfer },
      { path: "deposit", Component: CreateDeposit },
      { path: "withdraw", Component: CreateWithdrawal },
      { path: "place", Component: PlaceProtocols },
      { path: "place/blend", Component: PlaceBlend },
      { path: "place/xccy", Component: PlaceXccy },
      { path: "place/positions", Component: PlacePositions },
      { path: "transfer-success/:id", Component: TransferSuccess },
      { path: "payment-links", Component: PaymentLinksPage },
      { path: "pay/:invoiceId/confirm", Component: InvoiceConfirmPage },
      { path: "payment-links/:linkId", Component: PaymentLinkPage },
      { path: "transactions", Component: TransactionsPage },
      { path: "contacts", Component: Contacts },
      { path: "contacts/new", Component: AddContactPage },
      { path: "contacts/:contactId/edit", Component: EditContactPage },
      {
        path: "multisig",
        Component: MultisigLayout,
        children: [
          { index: true, Component: MultisigHomePage },
          { path: "all", Component: MultisigAllPage },
          { path: "new", Component: MultisigCreatePage },
          { path: "open", Component: MultisigOpenPage },
          { path: ":accountId", Component: MultisigAccountPage },
          { path: ":accountId/members", Component: MultisigMembersPage },
          { path: ":accountId/members/change", Component: MultisigChangePage },
          { path: ":accountId/propose", Component: MultisigProposePage },
          { path: ":accountId/receive", Component: MultisigReceivePage },
          { path: ":accountId/transfer", Component: MultisigTransferPage },
          { path: ":accountId/withdraw", Component: MultisigWithdrawPage },
          {
            path: ":accountId/requests/:requestId",
            Component: MultisigRequestPage,
          },
        ],
      },
      { path: "about", Component: About },
      { path: "privacy-policy", Component: PrivacyPolicy },
      {
        path: "settings",
        Component: SettingsLayout,
        children: [
          { index: true, Component: SettingsGeneral },
          { path: "general", element: <Navigate to="/settings" replace /> },
          { path: "notifications", Component: SettingsNotifications },
          { path: "api-keys", Component: SettingsApiKeys },
          { path: "referral-program", element: <Navigate to="/" replace /> },
        ],
      },
      { path: "*", Component: NotFound },
    ],
  },
]);
