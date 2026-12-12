# PaperTrade - crypto paper-trading app

Practise trading crypto with 10,000 virtual USDT on live Binance prices. No real money.

- **react-frontend/** - React (create-react-app + craco), plain hooks and CSS
- **express-server/** - Express.js + MySQL API (login with a 15-digit key, market + limit orders, close positions)

## Features
- Home: animated hero (word reveal, typewriter, SVG chart), live board, top gainers/losers/volume, terminal demo
- Markets: 16 live pairs, search + sort
- Trade: hand-made SVG candle chart (1M-1D), live order book, recent trades, market + limit orders,
  your trades shown on the chart (B / S markers), open-order lines, close position button
- Leverage: slider 1x-125x in the Buy/Sell panel (Long / Short above 1x), live P/L, liquidation price, auto-liquidation
- Portfolio: balance, holdings, P/L, open orders, leveraged positions, history, close one / close all, reset
- Login: no email or password - a random 15-digit key is your account (stored only as a hash)

## How to run

### 1. Database (MySQL 8 or MariaDB)
```
mysql -u root -p < express-server/schema.sql
```

### 2. Express server
```
cd express-server
cp .env.example .env        # fill in DB_PASSWORD, JWT_SECRET, KEY_PEPPER
npm install
npm run dev                 # http://localhost:4000
```

### 3. React app
```
cd react-frontend
cp .env.example .env        # REACT_APP_API_URL=http://localhost:4000/api
yarn install                # or: npm install --legacy-peer-deps
yarn start                  # http://localhost:3000
```
Open http://localhost:3000, click Log in -> Create an account, save the 15-digit key, and start trading.
(Use the same key later to log in again.)

## Where to look in the code
| What | File |
|---|---|
| All calls to the server | react-frontend/src/lib/api.js |
| Login session | react-frontend/src/hooks/useAuth.js, pages/Login.js |
| Wallet, orders, polling | react-frontend/src/hooks/usePortfolio.js |
| Live prices (Binance WebSocket + REST) | react-frontend/src/hooks/useTickers.js, lib/market.js |
| Candle chart | react-frontend/src/components/CandleChart.js |
| Buy/sell panel | react-frontend/src/components/TradePanel.js |
| Pages | react-frontend/src/pages/ |
| All styles | react-frontend/src/App.css |
| Express routes | express-server/routes/auth.js, routes/portfolio.js |
| Fees, buying/selling, leverage + liquidation rules | express-server/trading.js |
| Leverage slider / positions table | react-frontend/src/components/LeverageControl.js, Positions.js |
| Limit-order filler + liquidation check (runs every 5 s) | express-server/matcher.js |
| Database tables | express-server/schema.sql |

Market data: Binance public data API (data-api.binance.vision). Practice only.
