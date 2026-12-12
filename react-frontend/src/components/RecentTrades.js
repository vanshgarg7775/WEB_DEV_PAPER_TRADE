import { fmtPrice, fmtQty } from "../lib/market";

export default function RecentTrades({ trades }) {
  return (
    <section className="panel trades" data-testid="recent-trades">
      <h3 className="panel-title">Market Trades</h3>
      <div className="ob-head"><span>Price (USDT)</span><span>Amount</span><span>Time</span></div>
      {trades.map((t) => (
        <div className="ob-row" key={t.id}>
          <span className={`mono ${t.isBuyerMaker ? "down" : "up"}`}>{fmtPrice(+t.price)}</span>
          <span className="mono">{fmtQty(+t.qty)}</span>
          <span className="mono muted">{new Date(t.time).toLocaleTimeString([], { hour12: false })}</span>
        </div>
      ))}
    </section>
  );
}
