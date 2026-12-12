export default function Unavailable({ status }) {
  if (status !== "error") return null;
  return (
    <div className="unavailable" data-testid="data-unavailable">
      Live data unavailable — your network may be blocking the market feed. Prices will appear once it reconnects.
    </div>
  );
}
