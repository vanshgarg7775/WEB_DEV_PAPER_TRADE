# PaperTrade API (Express + MySQL)

Separate from the preview's `/app/backend`. The React app currently stores accounts in the browser
(`frontend/src/lib/api.js`); this server is the drop-in replacement.

## Run
1. `mysql -u root -p < schema.sql`
2. `cp .env.example .env` and fill it in
3. `npm install && npm run dev`

## Login = 15-digit key (no email / password)
- Key is generated on the server, shown to the user once, stored only as `sha256(key + KEY_PEPPER)`.
- Login is rate limited (10 tries / 15 min / IP). Session = JWT (7 days).

## Endpoints
| Method | Path | Body | Returns |
|---|---|---|---|
| POST | /api/auth/register | - | `{ key, token }` |
| POST | /api/auth/login | `{ key }` | `{ token }` |
| GET | /api/portfolio | - | `{ usdt (available), locked, holdings: {SYM:{qty,cost,locked}}, history, orders }` |
| POST | /api/portfolio/trade | `{ side, symbol, qty }` | `{ price }` - price is fetched from Binance server-side |
| POST | /api/portfolio/orders | `{ side, symbol, qty, price }` | `{ id }` - limit order, reserves USDT (buy) or coins (sell) |
| POST | /api/portfolio/orders/:id/cancel | - | `{ ok }` |
| POST | /api/portfolio/close | `{ symbol? }` | `{ closed: [{symbol,qty,price}] }` - sells the whole position (all coins AND all leveraged positions if no symbol) at the live price |
| POST | /api/portfolio/positions | `{ side: long/short, symbol, qty, leverage 2-125 }` | `{ id, price, liqPrice }` - margin = qty*price/leverage |
| POST | /api/portfolio/positions/:id/close | - | `{ price, pnl }` |
| POST | /api/portfolio/reset | - | `{ ok }` |

Send `Authorization: Bearer <token>` on the portfolio routes.

## Connecting the React app (done)
`frontend/src/lib/api.js` calls this server; the address is `REACT_APP_API_URL` in `frontend/.env` (e.g. `http://localhost:4000/api`).
- Login/Create account -> `register` / `login`, JWT kept in localStorage (`papertrade-token`).
- `hooks/usePortfolio.js` loads `GET /portfolio` and sends `POST /portfolio/trade`; the server uses its own live price and returns it.
- In this preview, only the FastAPI port is public, so `backend/server.py` forwards `/api/auth|portfolio` to Express (`EXPRESS_URL` in backend/.env) and `REACT_APP_API_URL` is `<preview url>/api`. On your machine use `http://localhost:4000/api` and ignore the proxy.
- Set `CORS_ORIGIN` in this server's `.env` to the URL the React app runs on.

## Limit orders
`matcher.js` runs every 5 s: it fetches prices for coins with open orders and fills them (BUY when market <= limit, SELL when market >= limit)
at the better of limit/market price. Rules live in `trading.js` (shared with market orders). Max 20 open orders per user.
Run `schema.sql` again to create the `orders` table if you set the DB up earlier.

## Leverage
Long/short positions with 2x-125x leverage (`trading.js`: openPosition / closePosition). Margin and the 0.1% opening fee leave your balance;
closing pays back margin + profit - closing fee. Liquidation price: long = entry * (1 - 1/lev + 0.5%), short = entry * (1 + 1/lev - 0.5%).
`matcher.js` liquidates positions (margin lost) when the live price reaches that price.
