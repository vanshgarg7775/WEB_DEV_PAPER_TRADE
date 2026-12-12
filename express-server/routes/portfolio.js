const router = require("express").Router();
const db = require("../db");
const { requireAuth } = require("../auth");
const { MAX_LEVERAGE, OrderError, livePrices, reservedUsdt, reservedQty, applyTrade, openPosition, closePosition } = require("../trading");

const START_BALANCE = 10000;
const MAX_OPEN_ORDERS = 20;
const MAX_OPEN_POSITIONS = 20;
const validSymbol = (s) => typeof s === "string" && /^[A-Z0-9]{2,10}$/.test(s);
const validNumber = (n) => typeof n === "number" && n > 0 && n < 1e9;

router.use(requireAuth);

// Runs fn(conn) in a transaction. OrderError -> 400 with its message, anything else -> 500 handler.
async function inTransaction(res, fn) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    res.json(result);
  } catch (err) {
    await conn.rollback();
    if (err instanceof OrderError) return res.status(400).json({ error: err.message });
    throw err;
  } finally {
    conn.release();
  }
}

// GET /api/portfolio -> { usdt (available), locked (in open buy orders), holdings: { BTC: { qty, cost, locked } }, history, orders, positions (leveraged) }
router.get("/", async (req, res) => {
  const [[user]] = await db.query("SELECT usdt FROM users WHERE id = ?", [req.userId]);
  const [rows] = await db.query("SELECT symbol, qty, cost FROM holdings WHERE user_id = ?", [req.userId]);
  const [history] = await db.query(
    `SELECT id, created_at AS time, side, symbol, qty, price, total, fee
       FROM trades WHERE user_id = ? ORDER BY id DESC LIMIT 200`, [req.userId]);
  const [orders] = await db.query(
    `SELECT id, created_at AS time, side, symbol, qty, price, status, fill_price AS fillPrice
       FROM orders WHERE user_id = ? AND (status = 'open' OR closed_at > NOW() - INTERVAL 1 DAY)
       ORDER BY id DESC LIMIT 50`, [req.userId]);
  const [positions] = await db.query(
    `SELECT id, created_at AS time, side, symbol, qty, leverage, entry_price AS entry, margin, liq_price AS liq,
            status, close_price AS closePrice, pnl
       FROM positions WHERE user_id = ? AND (status = 'open' OR closed_at > NOW() - INTERVAL 1 DAY)
       ORDER BY id DESC LIMIT 50`, [req.userId]);
  const locked = await reservedUsdt(db, req.userId);
  const [sells] = await db.query(
    "SELECT symbol, SUM(qty) AS qty FROM orders WHERE user_id = ? AND side = 'sell' AND status = 'open' GROUP BY symbol", [req.userId]);
  const holdings = {};
  rows.forEach((h) => {
    holdings[h.symbol] = { qty: h.qty, cost: h.cost, locked: sells.find((x) => x.symbol === h.symbol)?.qty || 0 };
  });
  res.json({ usdt: user.usdt - locked, locked, holdings, history, orders, positions });
});

// POST /api/portfolio/trade  { side: "buy"|"sell", symbol: "BTC", qty: 0.5 }   (market order)
router.post("/trade", async (req, res) => {
  const { side, symbol, qty } = req.body;
  if (!["buy", "sell"].includes(side) || !validSymbol(symbol) || !validNumber(qty)) {
    return res.status(400).json({ error: "Invalid order" });
  }
  let price;
  try { price = (await livePrices([symbol]))[symbol]; } catch { return res.status(502).json({ error: "Live price unavailable" }); }
  if (!price) return res.status(400).json({ error: "Unknown coin" });

  await inTransaction(res, async (conn) => {
    await applyTrade(conn, req.userId, side, symbol, qty, price);
    return { price };
  });
});

// POST /api/portfolio/orders  { side, symbol, qty, price }   (limit order, filled later by matcher.js)
router.post("/orders", async (req, res) => {
  const { side, symbol, qty, price } = req.body;
  if (!["buy", "sell"].includes(side) || !validSymbol(symbol) || !validNumber(qty) || !validNumber(price)) {
    return res.status(400).json({ error: "Invalid order" });
  }
  try {
    if (!(await livePrices([symbol]))[symbol]) return res.status(400).json({ error: "Unknown coin" });
  } catch { return res.status(502).json({ error: "Live price unavailable" }); }

  await inTransaction(res, async (conn) => {
    const [[user]] = await conn.query("SELECT usdt FROM users WHERE id = ? FOR UPDATE", [req.userId]);
    const [[{ n }]] = await conn.query("SELECT COUNT(*) AS n FROM orders WHERE user_id = ? AND status = 'open'", [req.userId]);
    if (n >= MAX_OPEN_ORDERS) throw new OrderError(`You can have at most ${MAX_OPEN_ORDERS} open orders`);

    if (side === "buy") {
      const free = user.usdt - (await reservedUsdt(conn, req.userId));
      if (qty * price * 1.001 > free) throw new OrderError("Not enough virtual USDT for this order");
    } else {
      const [[held]] = await conn.query("SELECT qty FROM holdings WHERE user_id = ? AND symbol = ?", [req.userId, symbol]);
      const free = (held ? held.qty : 0) - (await reservedQty(conn, req.userId, symbol));
      if (qty > free + 1e-12) throw new OrderError(`You only have ${Math.max(free, 0)} ${symbol} available`);
    }
    const [result] = await conn.query("INSERT INTO orders (user_id, side, symbol, qty, price) VALUES (?, ?, ?, ?, ?)", [req.userId, side, symbol, qty, price]);
    return { id: result.insertId };
  });
});

// POST /api/portfolio/orders/:id/cancel
router.post("/orders/:id/cancel", async (req, res) => {
  const [result] = await db.query(
    "UPDATE orders SET status = 'cancelled', closed_at = NOW() WHERE id = ? AND user_id = ? AND status = 'open'",
    [req.params.id, req.userId]);
  if (!result.affectedRows) return res.status(404).json({ error: "Order not found or already filled" });
  res.json({ ok: true });
});

// POST /api/portfolio/positions  { side: "long"|"short", symbol, qty, leverage: 2..125 }   (market, leveraged)
router.post("/positions", async (req, res) => {
  const { side, symbol, qty, leverage } = req.body;
  if (!["long", "short"].includes(side) || !validSymbol(symbol) || !validNumber(qty)
      || !Number.isInteger(leverage) || leverage < 2 || leverage > MAX_LEVERAGE) {
    return res.status(400).json({ error: "Invalid position" });
  }
  let price;
  try { price = (await livePrices([symbol]))[symbol]; } catch { return res.status(502).json({ error: "Live price unavailable" }); }
  if (!price) return res.status(400).json({ error: "Unknown coin" });

  await inTransaction(res, async (conn) => {
    const [[{ n }]] = await conn.query("SELECT COUNT(*) AS n FROM positions WHERE user_id = ? AND status = 'open'", [req.userId]);
    if (n >= MAX_OPEN_POSITIONS) throw new OrderError(`You can have at most ${MAX_OPEN_POSITIONS} open leveraged positions`);
    const { id, liqPrice } = await openPosition(conn, req.userId, side, symbol, qty, leverage, price);
    return { id, price, liqPrice };
  });
});

// POST /api/portfolio/positions/:id/close   -> closes one leveraged position at the live price
router.post("/positions/:id/close", async (req, res) => {
  const [[pos]] = await db.query("SELECT symbol FROM positions WHERE id = ? AND user_id = ? AND status = 'open'", [req.params.id, req.userId]);
  if (!pos) return res.status(404).json({ error: "Position not found or already closed" });
  let price;
  try { price = (await livePrices([pos.symbol]))[pos.symbol]; } catch { return res.status(502).json({ error: "Live price unavailable" }); }
  await inTransaction(res, async (conn) => {
    const result = await closePosition(conn, req.params.id, price);
    if (!result) throw new OrderError("Position already closed or liquidated");
    return { price, pnl: result.pnl };
  });
});

// POST /api/portfolio/close  { symbol? }   sells everything you hold of that coin (or of every coin if no symbol)
// at the live price, and cancels the open sell orders that were holding those coins.
router.post("/close", async (req, res) => {
  const { symbol } = req.body || {};
  if (symbol !== undefined && !validSymbol(symbol)) return res.status(400).json({ error: "Invalid coin" });
  const [held] = symbol
    ? await db.query("SELECT symbol FROM holdings WHERE user_id = ? AND symbol = ?", [req.userId, symbol])
    : await db.query("SELECT symbol FROM holdings WHERE user_id = ?", [req.userId]);
  // Closing everything (no symbol) also closes every leveraged position.
  const [leveraged] = symbol ? [[]] : await db.query("SELECT id, symbol FROM positions WHERE user_id = ? AND status = 'open'", [req.userId]);
  if (!held.length && !leveraged.length) return res.status(400).json({ error: "You have nothing to close" });

  let prices;
  try { prices = await livePrices([...new Set([...held, ...leveraged].map((h) => h.symbol))]); } catch { return res.status(502).json({ error: "Live price unavailable" }); }

  await inTransaction(res, async (conn) => {
    const closed = [];
    for (const { symbol: sym } of held) {
      if (!prices[sym]) throw new OrderError(`No live price for ${sym}`);
      await conn.query("UPDATE orders SET status = 'cancelled', closed_at = NOW() WHERE user_id = ? AND symbol = ? AND side = 'sell' AND status = 'open'", [req.userId, sym]);
      const [[cur]] = await conn.query("SELECT qty FROM holdings WHERE user_id = ? AND symbol = ? FOR UPDATE", [req.userId, sym]);
      if (!cur) continue;
      await applyTrade(conn, req.userId, "sell", sym, cur.qty, prices[sym]);
      closed.push({ symbol: sym, qty: cur.qty, price: prices[sym] });
    }
    for (const p of leveraged) {
      if (!prices[p.symbol]) throw new OrderError(`No live price for ${p.symbol}`);
      if (await closePosition(conn, p.id, prices[p.symbol])) closed.push({ symbol: p.symbol, leveraged: true, price: prices[p.symbol] });
    }
    return { closed };
  });
});

// POST /api/portfolio/reset -> back to 10,000 USDT, no holdings, history, orders or positions
router.post("/reset", async (req, res) => {
  await db.query("DELETE FROM holdings WHERE user_id = ?", [req.userId]);
  await db.query("DELETE FROM trades WHERE user_id = ?", [req.userId]);
  await db.query("DELETE FROM orders WHERE user_id = ?", [req.userId]);
  await db.query("DELETE FROM positions WHERE user_id = ?", [req.userId]);
  await db.query("UPDATE users SET usdt = ? WHERE id = ?", [START_BALANCE, req.userId]);
  res.json({ ok: true });
});

module.exports = router;
