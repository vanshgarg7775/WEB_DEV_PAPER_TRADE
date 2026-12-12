import { CoinBadge } from "./Logo";
import { findCoin, fmtPrice, fmtQty } from "../lib/market";

// Open limit orders. Pass `symbol` to show only one coin.
export default function OpenOrders({ orders, symbol, onCancel }) {
  const open = orders.filter((o) => o.status === "open" && (!symbol || o.symbol === symbol));

  return (
    <div className="orders-list" data-testid="open-orders">
      {open.map((o) => (
        <div className="order-row" key={o.id} data-testid={`order-${o.id}`}>
          <span className="coin-cell"><CoinBadge coin={findCoin(o.symbol)} size={22} /><b>{o.symbol}</b></span>
          <span className={o.side === "buy" ? "up" : "down"}>{o.side.toUpperCase()}</span>
          <span className="mono">{fmtQty(o.qty)}</span>
          <span className="mono">@ {fmtPrice(o.price)}</span>
          <button className="btn-small" onClick={() => onCancel(o.id)} data-testid={`cancel-order-${o.id}`}>Cancel</button>
        </div>
      ))}
      {!open.length && <p className="muted empty" data-testid="no-open-orders">No open limit orders.</p>}
    </div>
  );
}
