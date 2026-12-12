import { Link } from "react-router-dom";
import { CoinBadge } from "../components/Logo";
import OpenOrders from "../components/OpenOrders";
import Positions, { PositionHistory } from "../components/Positions";
import { findCoin, fmtPct, fmtPrice, fmtQty, fmtUsd, pair, positionPnl, START_BALANCE } from "../lib/market";

function Summary({ label, value, sub, className = "", testId }) {
  return (
    <div className="summary-card" data-testid={testId}>
      <span>{label}</span>
      <b className={`mono ${className}`}>{value}</b>
      {sub && <small className={`mono ${className}`}>{sub}</small>}
    </div>
  );
}

export default function Portfolio({ tickers, portfolio, onReset, onCancelOrder, onClose, onClosePosition }) {
  const holdings = Object.entries(portfolio.holdings).map(([symbol, h]) => {
    const price = tickers[pair(symbol)]?.price || h.cost / h.qty;
    const value = h.qty * price;
    return { coin: findCoin(symbol), ...h, price, value, pnl: value - h.cost, pnlPct: h.cost ? ((value - h.cost) / h.cost) * 100 : 0 };
  });
  const invested = holdings.reduce((s, h) => s + h.value, 0);
  const openPositions = portfolio.positions.filter((p) => p.status === "open");
  // margin still belongs to you, plus (or minus) the profit so far
  const leverageValue = openPositions.reduce((sum, p) => sum + p.margin + positionPnl(p, tickers[pair(p.symbol)]?.price || p.entry), 0);
  const total = portfolio.usdt + portfolio.locked + invested + leverageValue;
  const totalPnl = total - START_BALANCE;

  function reset() {
    if (window.confirm("Reset your account to 10,000 virtual USDT? All holdings and history will be cleared.")) onReset();
  }

  function closeAll() {
    if (window.confirm("Sell every coin you hold at the current market price?")) onClose();
  }

  function closeOne(e, symbol) {
    e.preventDefault(); // the row is a link to the trade page, don't follow it
    onClose(symbol);
  }

  return (
    <main className="wrap page" data-testid="portfolio-page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Portfolio</h1>
          <p className="muted">Your virtual wallet for this key.</p>
        </div>
        <div className="head-actions">
          {(holdings.length > 0 || openPositions.length > 0) && <button className="btn-close big" onClick={closeAll} data-testid="close-all-button">Close all positions</button>}
          <button className="btn-ghost" onClick={reset} data-testid="reset-account-button">Reset account</button>
        </div>
      </div>
      <div className="summary">
        <Summary label="Total value" value={`${fmtUsd(total)} USDT`} testId="summary-total" />
        <Summary label="Total profit / loss" value={`${totalPnl >= 0 ? "+" : ""}${fmtUsd(totalPnl)} USDT`} sub={fmtPct((totalPnl / START_BALANCE) * 100)} className={totalPnl >= 0 ? "up" : "down"} testId="summary-pnl" />
        <Summary label="Available USDT" value={fmtUsd(portfolio.usdt)} sub={portfolio.locked > 0 ? `${fmtUsd(portfolio.locked)} in open orders` : null} testId="summary-usdt" />
        <Summary label="In coins" value={fmtUsd(invested)} testId="summary-invested" />
        <Summary label="In leverage" value={fmtUsd(leverageValue)} sub={openPositions.length ? `${openPositions.length} open position${openPositions.length > 1 ? "s" : ""}` : null} testId="summary-leverage" />
      </div>

      <h2 className="section-title sm">Holdings</h2>
      <div className="dtable holdings" data-testid="holdings-table">
        <div className="t-row t-head"><span>Coin</span><span>Amount</span><span className="hide-sm">Price</span><span>Value</span><span>P/L</span><span /></div>
        {holdings.map((h) => (
          <Link to={`/trade/${h.coin.symbol}`} className="t-row" key={h.coin.symbol} data-testid={`holding-${h.coin.symbol}`}>
            <span className="coin-cell"><CoinBadge coin={h.coin} /><b>{h.coin.symbol}</b></span>
            <span className="mono">{fmtQty(h.qty)}</span>
            <span className="mono hide-sm">{fmtPrice(h.price)}</span>
            <span className="mono">{fmtUsd(h.value)}</span>
            <span className={`mono ${h.pnl >= 0 ? "up" : "down"}`}>{h.pnl >= 0 ? "+" : ""}{fmtUsd(h.pnl)}<small> {fmtPct(h.pnlPct)}</small></span>
            <button className="btn-close" onClick={(e) => closeOne(e, h.coin.symbol)} data-testid={`close-${h.coin.symbol}`}>Close</button>
          </Link>
        ))}
        {!holdings.length && (
          <div className="empty"><p className="muted">No holdings yet.</p><Link to="/trade/BTC" className="btn-primary" data-testid="empty-start-trading">Make your first trade</Link></div>
        )}
      </div>

      <h2 className="section-title sm">Leveraged positions</h2>
      <div className="dtable" data-testid="positions-table">
        <Positions positions={portfolio.positions} tickers={tickers} onClose={onClosePosition} />
      </div>
      <PositionHistory positions={portfolio.positions} />

      <h2 className="section-title sm">Open orders</h2>
      <div className="dtable" data-testid="orders-table">
        <OpenOrders orders={portfolio.orders} onCancel={onCancelOrder} />
      </div>

      <h2 className="section-title sm">Trade history</h2>
      <div className="dtable history" data-testid="history-table">
        <div className="t-row t-head"><span>Time</span><span>Pair</span><span>Side</span><span className="hide-sm">Price</span><span>Amount</span><span className="hide-sm">Total</span></div>
        {portfolio.history.map((e) => (
          <div className="t-row" key={e.id}>
            <span className="mono muted">{new Date(e.time).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
            <span><b>{e.symbol}</b>/USDT</span>
            <span className={e.side === "buy" ? "up" : "down"}>{e.side.toUpperCase()}</span>
            <span className="mono hide-sm">{fmtPrice(e.price)}</span>
            <span className="mono">{fmtQty(e.qty)}</span>
            <span className="mono hide-sm">{fmtUsd(e.total)}</span>
          </div>
        ))}
        {!portfolio.history.length && <p className="muted empty">Your trades will appear here.</p>}
      </div>
    </main>
  );
}
