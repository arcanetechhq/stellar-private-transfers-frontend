import "./protocol-mark.css";

type ProtocolMarkProperties = {
  label: string;
  logoUrl?: string;
};

export function ProtocolMark({ label, logoUrl }: ProtocolMarkProperties) {
  return (
    <span className="protocol-mark" aria-hidden="true">
      {logoUrl ? <img alt="" src={logoUrl} /> : label.slice(0, 1).toUpperCase()}
    </span>
  );
}
