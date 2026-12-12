import { fmtPrice, fmtQty, fmtUsd } from "../lib/market";

// My filled trades for one coin (the same trades are marked B / S on the chart).
export default function MyTrades({ trades, symbol }) {
  return (
    <section className="panel" data-testid="my-trades">
      <h3 className="panel-title">My trades · {symbol}</h3>
      <div className="mytrades-head"><span>Time</span><span>Side</span><span>Price</span><span>Amount</span><span>Total</span></div>
      {trades.slice(0, 20).map((t) => (
        <div className="mytrades-row" key={t.id} data-testid={`my-trade-${t.id}`}>
          <span className="mono muted">{new Date(t.time).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
          <span className={t.side === "buy" ? "up" : "down"}>{t.side.toUpperCase()}</span>
          <span className="mono">{fmtPrice(t.price)}</span>
          <span className="mono">{fmtQty(t.qty)}</span>
          <span className="mono">{fmtUsd(t.total)}</span>
        </div>
      ))}
      {!trades.length && <p className="muted empty-note" data-testid="no-my-trades">No trades in {symbol} yet. Your buys and sells appear here and on the chart.</p>}
    </section>
  );
}
