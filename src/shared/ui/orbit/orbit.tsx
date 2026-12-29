import type React from "react";

const ORBIT_LINES = 28;
const HALF_TURN = 180;

export function Orbit(): React.JSX.Element {
  return (
    <svg className="tre-orbit" viewBox="-160 -160 320 320" fill="none" stroke="currentColor" aria-hidden="true">
      {Array.from({ length: ORBIT_LINES }, (_unused, index) => {
        const degrees = index * HALF_TURN / ORBIT_LINES;
        return <ellipse key={degrees} rx="148" ry="80" transform={"rotate(" + degrees + ")"} />;
      })}
      <circle r="73" opacity=".6" />
      <circle r="61" strokeDasharray="1 5" strokeWidth="4" />
    </svg>
  );
}
