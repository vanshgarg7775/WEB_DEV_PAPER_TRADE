// Checks open limit orders every few seconds and fills the ones the market has reached.
// A BUY fills when market <= limit, a SELL when market >= limit.
// It also liquidates leveraged positions whose liquidation price was reached.
// The fill price is the better of limit and market for the user (price improvement).
const db = require("./db");
const { OrderError, livePrices, applyTrade, closePosition } = require("./trading");

let running = false;

async function fillOrder(orderId, marketPrice) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    // Lock the order so it can't be filled twice or cancelled at the same moment.
    const [[order]] = await conn.query("SELECT * FROM orders WHERE id = ? AND status = 'open' FOR UPDATE", [orderId]);
    if (!order) return conn.rollback();

    const fillPrice = order.side === "buy" ? Math.min(order.price, marketPrice) : Math.max(order.price, marketPrice);
    // Close it first so its own reservation doesn't block the trade.
    await conn.query("UPDATE orders SET status = 'filled', fill_price = ?, closed_at = NOW() WHERE id = ?", [fillPrice, orderId]);
    try {
      await applyTrade(conn, order.user_id, order.side, order.symbol, order.qty, fillPrice);
    } catch (err) {
      if (!(err instanceof OrderError)) throw err;
      // e.g. the coins were sold some other way: cancel instead of filling.
      await conn.query("UPDATE orders SET status = 'cancelled', fill_price = NULL WHERE id = ?", [orderId]);
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    console.error("fillOrder failed", orderId, err.message);
  } finally {
    conn.release();
  }
}

async function liquidate(positionId, mark) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await closePosition(conn, positionId, mark, "liquidated");
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    console.error("liquidate failed", positionId, err.message);
  } finally {
    conn.release();
  }
}

async function matchOrders() {
  if (running) return;
  running = true;
  try {
    const [open] = await db.query("SELECT id, side, symbol, price FROM orders WHERE status = 'open'");
    const [positions] = await db.query("SELECT id, side, symbol, liq_price FROM positions WHERE status = 'open'");
    if (!open.length && !positions.length) return;
    const prices = await livePrices([...new Set([...open, ...positions].map((x) => x.symbol))]);
    for (const p of positions) {
      const mark = prices[p.symbol];
      if (mark && ((p.side === "long" && mark <= p.liq_price) || (p.side === "short" && mark >= p.liq_price))) await liquidate(p.id, mark);
    }
    for (const o of open) {
      const market = prices[o.symbol];
      if (!market) continue;
      if ((o.side === "buy" && market <= o.price) || (o.side === "sell" && market >= o.price)) await fillOrder(o.id, market);
    }
  } catch (err) {
    console.error("matcher:", err.message); // e.g. Binance unreachable: try again next tick
  } finally {
    running = false;
  }
}

module.exports = { startMatcher: () => setInterval(matchOrders, 5000) };
