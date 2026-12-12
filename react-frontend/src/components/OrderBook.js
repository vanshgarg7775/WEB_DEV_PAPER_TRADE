import { fmtPrice, fmtQty } from "../lib/market";

function Side({ rows, type }) {
  const max = Math.max(...rows.map((r) => r[1]), 0) || 1;
  return rows.map(([price, qty]) => (
    <div className={`ob-row ${type}`} key={type + price}>
      <i className="ob-depth" style={{ width: `${(qty / max) * 100}%` }} />
      <span className="mono price">{fmtPrice(price)}</span>
      <span className="mono">{fmtQty(qty)}</span>
      <span className="mono hide-sm">{fmtQty(price * qty)}</span>
    </div>
  ));
}

export default function OrderBook({ book, price, change }) {
  const asks = (book?.asks || []).slice(0, 12).reverse();
  const bids = (book?.bids || []).slice(0, 12);
  return (
    <section className="panel orderbook" data-testid="order-book">
      <h3 className="panel-title">Order Book</h3>
      <div className="ob-head"><span>Price (USDT)</span><span>Amount</span><span className="hide-sm">Total</span></div>
      <Side rows={asks} type="ask" />
      <div className={`ob-mid mono ${change >= 0 ? "up" : "down"}`} data-testid="order-book-mid">
        {fmtPrice(price)} <small>{change >= 0 ? "▲" : "▼"}</small>
      </div>
      <Side rows={bids} type="bid" />
    </section>
  );
}
