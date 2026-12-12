import { CoinBadge } from "./Logo";
import { findCoin, fmtPct, fmtPrice, fmtQty, fmtUsd, pair, positionPnl } from "../lib/market";

// Open leveraged positions with live profit/loss. Pass `symbol` to show only one coin.
export default function Positions({ positions, tickers, symbol, onClose }) {
  const open = positions.filter((p) => p.status === "open" && (!symbol || p.symbol === symbol));

  return (
    <div className="pos-table" data-testid="positions-list">
      {open.length > 0 && (
        <div className="pos-row pos-head"><span>Coin</span><span>Size</span><span className="hide-sm">Entry</span><span className="hide-sm">Mark</span><span>Liq. price</span><span className="hide-sm">Margin</span><span>P/L</span><span /></div>
      )}
      {open.map((p) => {
        const mark = tickers[pair(p.symbol)]?.price || p.entry;
        const pnl = positionPnl(p, mark);
        return (
          <div className="pos-row" key={p.id} data-testid={`position-${p.id}`}>
            <span className="coin-cell"><CoinBadge coin={findCoin(p.symbol)} size={22} /><span><b>{p.symbol}</b><small className={p.side === "long" ? "up" : "down"}>{p.side.toUpperCase()} {p.leverage}x</small></span></span>
            <span className="mono">{fmtQty(p.qty)}</span>
            <span className="mono hide-sm">{fmtPrice(p.entry)}</span>
            <span className="mono hide-sm">{fmtPrice(mark)}</span>
            <span className="mono down">{fmtPrice(p.liq)}</span>
            <span className="mono hide-sm">{fmtUsd(p.margin)}</span>
            <span className={`mono ${pnl >= 0 ? "up" : "down"}`} data-testid={`position-pnl-${p.id}`}>{pnl >= 0 ? "+" : ""}{fmtUsd(pnl)}<small> {fmtPct((pnl / p.margin) * 100)}</small></span>
            <button className="btn-close" onClick={() => onClose(p.id)} data-testid={`close-position-${p.id}`}>Close</button>
          </div>
        );
      })}
      {!open.length && <p className="muted empty-note" data-testid="no-positions">No open leveraged positions.</p>}
    </div>
  );
}

// Positions that were closed or liquidated in the last 24 hours.
export function PositionHistory({ positions }) {
  const done = positions.filter((p) => p.status !== "open");
  if (!done.length) return null;
  return (
    <div className="pos-table" data-testid="position-history">
      <div className="pos-row pos-head done"><span>Coin</span><span>Size</span><span className="hide-sm">Entry</span><span>Exit</span><span>Result</span><span>P/L</span></div>
      {done.map((p) => (
        <div className="pos-row done" key={p.id} data-testid={`closed-position-${p.id}`}>
          <span className="coin-cell"><CoinBadge coin={findCoin(p.symbol)} size={22} /><span><b>{p.symbol}</b><small className={p.side === "long" ? "up" : "down"}>{p.side.toUpperCase()} {p.leverage}x</small></span></span>
          <span className="mono">{fmtQty(p.qty)}</span>
          <span className="mono hide-sm">{fmtPrice(p.entry)}</span>
          <span className="mono">{fmtPrice(p.closePrice)}</span>
          <span className={p.status === "liquidated" ? "down" : "muted"}>{p.status === "liquidated" ? "LIQUIDATED" : "Closed"}</span>
          <span className={`mono ${p.pnl >= 0 ? "up" : "down"}`}>{p.pnl >= 0 ? "+" : ""}{fmtUsd(p.pnl)}</span>
        </div>
      ))}
    </div>
  );
}
