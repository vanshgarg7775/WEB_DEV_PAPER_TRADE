// Shared trading rules. Used by market orders (routes/portfolio.js) and limit-order fills (matcher.js).
const FEE = 0.001; // 0.1% per trade, same as the frontend

// A problem the user should see (as opposed to a database crash).
class OrderError extends Error {}

// Price comes from Binance on the server, so users can't send a fake price.
async function livePrices(symbols) {
  const list = JSON.stringify(symbols.map((s) => `${s}USDT`));
  const r = await fetch(`${process.env.BINANCE_API}/ticker/price?symbols=${encodeURIComponent(list)}`);
  if (!r.ok) throw new Error("Price unavailable");
  const prices = {};
  (await r.json()).forEach((p) => { prices[p.symbol.replace(/USDT$/, "")] = Number(p.price); });
  return prices;
}

// USDT promised to open limit BUY orders.
async function reservedUsdt(conn, userId) {
  const [[row]] = await conn.query(
    "SELECT COALESCE(SUM(qty * price * (1 + ?)), 0) AS v FROM orders WHERE user_id = ? AND side = 'buy' AND status = 'open'",
    [FEE, userId]);
  return row.v;
}

// Coins promised to open limit SELL orders.
async function reservedQty(conn, userId, symbol) {
  const [[row]] = await conn.query(
    "SELECT COALESCE(SUM(qty), 0) AS v FROM orders WHERE user_id = ? AND symbol = ? AND side = 'sell' AND status = 'open'",
    [userId, symbol]);
  return row.v;
}

// Moves money/coins and records the trade. Call inside a transaction.
async function applyTrade(conn, userId, side, symbol, qty, price) {
  const value = qty * price;
  const fee = value * FEE;
  const [[user]] = await conn.query("SELECT usdt FROM users WHERE id = ? FOR UPDATE", [userId]);
  const [[held]] = await conn.query("SELECT qty, cost FROM holdings WHERE user_id = ? AND symbol = ?", [userId, symbol]);
  const heldQty = held ? held.qty : 0;
  const heldCost = held ? held.cost : 0;

  if (side === "buy") {
    if (value + fee > user.usdt - (await reservedUsdt(conn, userId)) + 1e-9) throw new OrderError("Not enough virtual USDT");
    await conn.query("UPDATE users SET usdt = usdt - ? WHERE id = ?", [value + fee, userId]);
    await conn.query(
      `INSERT INTO holdings (user_id, symbol, qty, cost) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE qty = qty + VALUES(qty), cost = cost + VALUES(cost)`,
      [userId, symbol, qty, value + fee]);
  } else {
    const free = heldQty - (await reservedQty(conn, userId, symbol));
    if (qty > free + 1e-12) throw new OrderError(`You only have ${Math.max(free, 0)} ${symbol} available`);
    await conn.query("UPDATE users SET usdt = usdt + ? WHERE id = ?", [value - fee, userId]);
    const left = heldQty - qty;
    if (left <= 1e-12) await conn.query("DELETE FROM holdings WHERE user_id = ? AND symbol = ?", [userId, symbol]);
    else await conn.query("UPDATE holdings SET qty = ?, cost = ? WHERE user_id = ? AND symbol = ?",
      [left, heldCost * (left / heldQty), userId, symbol]);
  }

  await conn.query(
    "INSERT INTO trades (user_id, side, symbol, qty, price, total, fee) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [userId, side, symbol, qty, price, value, fee]);
}

// ---------- Leveraged positions ----------
const MAINTENANCE = 0.005; // a position is liquidated when the loss eats all margin except this 0.5%
const MAX_LEVERAGE = 125;

const liqPriceOf = (side, entry, leverage) =>
  side === "long" ? entry * (1 - 1 / leverage + MAINTENANCE) : entry * (1 + 1 / leverage - MAINTENANCE);

const pnlOf = (side, entry, mark, qty) => (side === "long" ? mark - entry : entry - mark) * qty;

// Takes margin + opening fee from the balance and records the position. Call inside a transaction.
async function openPosition(conn, userId, side, symbol, qty, leverage, price) {
  const notional = qty * price;
  const margin = notional / leverage;
  const fee = notional * FEE;
  const [[user]] = await conn.query("SELECT usdt FROM users WHERE id = ? FOR UPDATE", [userId]);
  if (margin + fee > user.usdt - (await reservedUsdt(conn, userId)) + 1e-9) throw new OrderError("Not enough virtual USDT for this margin");
  await conn.query("UPDATE users SET usdt = usdt - ? WHERE id = ?", [margin + fee, userId]);
  const [result] = await conn.query(
    `INSERT INTO positions (user_id, side, symbol, qty, leverage, entry_price, margin, fee_open, liq_price)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [userId, side, symbol, qty, leverage, price, margin, fee, liqPriceOf(side, price, leverage)]);
  return { id: result.insertId, liqPrice: liqPriceOf(side, price, leverage) };
}

// Closes (or liquidates) an open position at `mark`. Call inside a transaction; returns false if it was already closed.
async function closePosition(conn, positionId, mark, status = "closed") {
  const [[pos]] = await conn.query("SELECT * FROM positions WHERE id = ? AND status = 'open' FOR UPDATE", [positionId]);
  if (!pos) return false;
  const closeFee = pos.qty * mark * FEE;
  const payout = status === "liquidated" ? 0 : Math.max(0, pos.margin + pnlOf(pos.side, pos.entry_price, mark, pos.qty) - closeFee);
  await conn.query("UPDATE users SET usdt = usdt + ? WHERE id = ?", [payout, pos.user_id]);
  await conn.query(
    "UPDATE positions SET status = ?, close_price = ?, pnl = ?, closed_at = NOW() WHERE id = ?",
    [status, mark, payout - pos.margin - pos.fee_open, positionId]);
  return { symbol: pos.symbol, side: pos.side, pnl: payout - pos.margin - pos.fee_open };
}

module.exports = { FEE, MAX_LEVERAGE, OrderError, livePrices, reservedUsdt, reservedQty, applyTrade, openPosition, closePosition };
