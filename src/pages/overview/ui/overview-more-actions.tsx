import React from "react";
import { MoreVertical } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

export function OverviewMoreActions(): React.JSX.Element {
  const { t: translateOverview } = useTranslation("overview");
  const { t: translateInvoice } = useTranslation("invoice");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="balance-card__action-button balance-card__more-button"
          data-variant="outline"
          data-testid="overview-more-actions"
          aria-label={translateOverview("moreActions")}
        >
          <MoreVertical />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link
            to="/payment-links"
            data-testid="overview-create-invoice"
          >
            {translateInvoice("createInvoice")}
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
