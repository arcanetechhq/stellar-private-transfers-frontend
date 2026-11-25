import React from "react";
import { cn } from "@/shared/lib/cn";
import "./accrue-button.css";

type AccrueButtonProperties = React.ComponentProps<"button"> & {
  label?: string;
  percent?: string;
};

export function AccrueButton({
  label,
  percent,
  className,
  type = "button",
  ...properties
}: AccrueButtonProperties) {
  return (
    <button
      type={type}
      className={cn("accrue-button", className)}
      {...(percent ? { "data-percent": percent } : {})}
      {...properties}
    >
      {label}
    </button>
  );
}
