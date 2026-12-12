import { Link } from "react-router-dom";
import { COINS, fmtPct, fmtPrice, pair } from "../lib/market";

export default function TickerTape({ tickers }) {
  const items = COINS.filter((c) => tickers[pair(c.symbol)]);
  if (!items.length) return null;
  const row = items.map((c) => {
    const t = tickers[pair(c.symbol)];
    return (
      <Link to={`/trade/${c.symbol}`} className="tape-item" key={c.symbol}>
        <b>{c.symbol}/USDT</b>
        <span className="mono">{fmtPrice(t.price)}</span>
        <span className={`mono ${t.change >= 0 ? "up" : "down"}`}>{fmtPct(t.change)}</span>
      </Link>
    );
  });
  return (
    <div className="tape" data-testid="ticker-tape">
      <div className="tape-track">
        <div className="tape-row">{row}</div>
        <div className="tape-row" aria-hidden="true">{row}</div>
      </div>
    </div>
  );
}
