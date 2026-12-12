import { useState } from "react";
import LeverageControl from "./LeverageControl";
import { FEE, fmtPrice, fmtQty, fmtUsd, liqPrice } from "../lib/market";

export default function TradePanel({ symbol, price, portfolio, onTrade, onLimitOrder, onOpenPosition, onClose }) {
  const [side, setSide] = useState("buy");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [type, setType] = useState("market"); // "market" | "limit"
  const [limitPrice, setLimitPrice] = useState("");
  const holding = portfolio.holdings[symbol];
  const position = holding?.qty || 0;
  const held = position - (holding?.locked || 0); // coins not reserved by open sell orders
  const qty = parseFloat(amount) || 0;
  const orderPrice = type === "limit" ? parseFloat(limitPrice) || 0 : price || 0;
  const total = qty * orderPrice;
  const [leverage, setLeverage] = useState(1);
  const leveraged = type === "market" && leverage > 1; // Buy = Long, Sell = Short
  const margin = total / leverage;
  const sideWord = leveraged ? (side === "buy" ? "Long" : "Short") : side === "buy" ? "Buy" : "Sell";

  function chooseType(next) {
    setType(next);
    if (next === "limit") setLeverage(1); // leverage only works with market orders
    if (next === "limit" && !limitPrice && price) setLimitPrice(String(price));
  }

  function fillPercent(p) {
    if (!orderPrice) return;
    let max = side === "buy" ? portfolio.usdt / (orderPrice * (1 + FEE)) : held;
    // leveraged: margin + fee must fit in the balance (a little spare room in case the price moves)
    if (leveraged) max = (portfolio.usdt / (1 / leverage + FEE) / orderPrice) * 0.995;
    setAmount(String(Math.floor(max * p * 1e6) / 1e6));
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    let ok;
    if (type === "limit") ok = await onLimitOrder(side, symbol, qty, orderPrice);
    else if (leveraged) ok = await onOpenPosition(side === "buy" ? "long" : "short", symbol, qty, leverage);
    else ok = await onTrade(side, symbol, qty);
    if (ok) setAmount("");
    setBusy(false);
  }

  return (
    <form className="panel trade-panel" onSubmit={submit} data-testid="trade-panel">
      <div className="side-tabs">
        <button type="button" className={side === "buy" ? "active buy" : ""} onClick={() => setSide("buy")} data-testid="tab-buy">{leveraged ? "Long" : "Buy"}</button>
        <button type="button" className={side === "sell" ? "active sell" : ""} onClick={() => setSide("sell")} data-testid="tab-sell">{leveraged ? "Short" : "Sell"}</button>
      </div>
      {position > 0 && (
        <div className="position-row" data-testid="position-row">
          <span>Your position <b className="mono">{fmtQty(position)} {symbol}</b></span>
          <button type="button" className="btn-close" onClick={() => onClose(symbol)} data-testid="close-position-button">Close position</button>
        </div>
      )}
      <div className="type-tabs" data-testid="order-type-tabs">
        <button type="button" className={type === "market" ? "active" : ""} onClick={() => chooseType("market")} data-testid="type-market">Market</button>
        <button type="button" className={type === "limit" ? "active" : ""} onClick={() => chooseType("limit")} data-testid="type-limit">Limit</button>
      </div>
      {type === "market" && <LeverageControl value={leverage} onChange={setLeverage} />}
      <div className="avail">
        <span>Available</span>
        <b className="mono" data-testid="trade-available">
          {side === "buy" || leveraged ? `${fmtUsd(portfolio.usdt)} USDT` : `${fmtQty(held)} ${symbol}`}
        </b>
      </div>
      <label className="field">
        <span>Price</span>
        {type === "limit"
          ? <input className="mono" data-testid="limit-price-input" inputMode="decimal" placeholder="0.00" value={limitPrice}
              onChange={(e) => setLimitPrice(e.target.value.replace(/[^0-9.]/g, ""))} />
          : <input className="mono" value="Market" readOnly />}
        <em>USDT</em>
      </label>
      <label className="field">
        <span>Amount</span>
        <input className="mono" data-testid="trade-amount-input" inputMode="decimal" placeholder="0.00" value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} />
        <em>{symbol}</em>
      </label>
      <div className="pct-row">
        {[0.25, 0.5, 0.75, 1].map((p) => (
          <button type="button" key={p} onClick={() => fillPercent(p)} data-testid={`pct-${p * 100}`}>{p * 100}%</button>
        ))}
      </div>
      {leveraged && (
        <>
          <div className="avail"><span>Margin ({leverage}x)</span><b className="mono" data-testid="trade-margin">{fmtUsd(margin)} USDT</b></div>
          <div className="avail"><span>Liquidation price</span><b className="mono down" data-testid="trade-liq">{price ? fmtPrice(liqPrice(side === "buy" ? "long" : "short", price, leverage)) : "--"}</b></div>
        </>
      )}
      <div className="avail"><span>{leveraged ? "Position size" : "Total"}</span><b className="mono" data-testid="trade-total">{fmtUsd(total)} USDT</b></div>
      <div className="avail muted"><span>Fee (0.1%)</span><span className="mono">{fmtUsd(total * FEE, 4)} USDT{leveraged ? " (to open)" : ""}</span></div>
      <button type="submit" className={`btn-trade ${side}`} data-testid="trade-submit-button" disabled={busy}>
        {type === "limit" ? `Place limit ${side}` : sideWord} {symbol}{leveraged ? ` ${leverage}x` : ""}
      </button>
      {type === "limit" && <p className="hint muted" data-testid="limit-hint">Fills automatically when the market {side === "buy" ? "drops to" : "rises to"} your price.</p>}
    </form>
  );
}
