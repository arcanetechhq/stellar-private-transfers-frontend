import type React from "react";
import "./stacked-logos.css";

type StackedLogosProperties = {
  back: React.ReactNode;
  front: React.ReactNode;
};

export function StackedLogos({ back, front }: StackedLogosProperties) {
  return (
    <span className="stacked-logos">
      <span className="stacked-logos__back">{back}</span>
      <span className="stacked-logos__front">{front}</span>
    </span>
  );
}
