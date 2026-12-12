import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import CandleChart from "../components/CandleChart";
import OrderBook from "../components/OrderBook";
import RecentTrades from "../components/RecentTrades";
import TradePanel from "../components/TradePanel";
import OpenOrders from "../components/OpenOrders";
import MyTrades from "../components/MyTrades";
import Positions from "../components/Positions";
import PriceFlash from "../components/PriceFlash";
import Unavailable from "../components/Unavailable";
import { CoinBadge } from "../components/Logo";
import { COINS, findCoin, fmtCompact, fmtPct, fmtPrice, getJSON, pair } from "../lib/market";

const RANGES = ["1m", "15m", "1h", "4h", "1d"];

function useMarketData(symbol, interval) {
  const [candles, setCandles] = useState([]);
  const [book, setBook] = useState(null);
  const [trades, setTrades] = useState([]);

  useEffect(() => {
    const loadCandles = () =>
      getJSON(`/klines?symbol=${pair(symbol)}&interval=${interval}&limit=90`)
        .then((rows) => setCandles((Array.isArray(rows) ? rows : []).map((k) => ({ time: k[0], open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] }))))
        .catch(() => {});
    setCandles([]);
    loadCandles();
    const timer = setInterval(loadCandles, 5000);
    return () => clearInterval(timer);
  }, [symbol, interval]);

  useEffect(() => {
    const loadBook = () => {
      getJSON(`/depth?symbol=${pair(symbol)}&limit=20`)
        .then((d) => setBook({ bids: (d?.bids || []).map((r) => [+r[0], +r[1]]), asks: (d?.asks || []).map((r) => [+r[0], +r[1]]) }))
        .catch(() => {});
      getJSON(`/trades?symbol=${pair(symbol)}&limit=18`)
        .then((list) => setTrades(Array.isArray(list) ? list.reverse() : []))
        .catch(() => {});
    };
    loadBook();
    const timer = setInterval(loadBook, 2000);
    return () => clearInterval(timer);
  }, [symbol]);

  return { candles, book, trades };
}

function Stat({ label, value, className = "" }) {
  return <div className="stat"><span>{label}</span><b className={`mono ${className}`}>{value}</b></div>;
}

export default function Trade({ tickers, status, portfolio, onTrade, onLimitOrder, onOpenPosition, onClosePosition, onCancelOrder, onClose }) {
  const { symbol: raw } = useParams();
  const coin = findCoin((raw || "BTC").toUpperCase());
  const [interval, setInterval_] = useState("1h");
  const { candles, book, trades } = useMarketData(coin.symbol, interval);
  const t = tickers[pair(coin.symbol)] || {};
  const price = t.price || candles[candles.length - 1]?.close || 0;
  const myTrades = portfolio.history.filter((h) => h.symbol === coin.symbol);
  const myOrders = portfolio.orders.filter((o) => o.status === "open" && o.symbol === coin.symbol);

  useEffect(() => {
    document.title = price ? `${fmtPrice(price)} | ${coin.symbol}USDT | PaperTrade` : "PaperTrade";
    return () => { document.title = "PaperTrade — Live Crypto Paper Trading"; };
  }, [price, coin.symbol]);

  return (
    <main className="trade-page" data-testid="trade-page">
      <div className="pair-bar">
        <div className="pair-name">
          <CoinBadge coin={coin} size={32} />
          <div><h1 data-testid="trade-pair-name">{coin.symbol}/USDT</h1><small>{coin.name}</small></div>
        </div>
        <div className="pair-price">
          <PriceFlash value={price} className={`mono big ${t.change >= 0 ? "up" : "down"}`} testId="trade-live-price">{fmtPrice(price)}</PriceFlash>
        </div>
        <div className="stats">
          <Stat label="24h Change" value={fmtPct(t.change)} className={t.change >= 0 ? "up" : "down"} />
          <Stat label="24h High" value={fmtPrice(t.high)} />
          <Stat label="24h Low" value={fmtPrice(t.low)} />
          <Stat label={`24h Vol (${coin.symbol})`} value={fmtCompact(t.volume)} />
          <Stat label="24h Vol (USDT)" value={fmtCompact(t.quoteVolume)} />
        </div>
      </div>
      <div className="coin-switch" data-testid="coin-switch">
        {COINS.map((c) => (
          <Link key={c.symbol} to={`/trade/${c.symbol}`} className={c.symbol === coin.symbol ? "active" : ""} data-testid={`switch-${c.symbol}`}>{c.symbol}</Link>
        ))}
      </div>
      <Unavailable status={status} />
      <div className="trade-grid">
        <div className="col-chart">
          <section className="panel">
            <div className="range-row">
              {RANGES.map((r) => (
                <button key={r} className={r === interval ? "active" : ""} onClick={() => setInterval_(r)} data-testid={`range-${r}`}>{r.toUpperCase()}</button>
              ))}
            </div>
            <CandleChart candles={candles} trades={myTrades} orders={myOrders} />
          </section>
          <TradePanel symbol={coin.symbol} price={price} portfolio={portfolio} onTrade={onTrade} onLimitOrder={onLimitOrder} onOpenPosition={onOpenPosition} onClose={onClose} />
          <section className="panel">
            <h3 className="panel-title">Open orders · {coin.symbol}</h3>
            <OpenOrders orders={portfolio.orders} symbol={coin.symbol} onCancel={onCancelOrder} />
          </section>
          <section className="panel" data-testid="leveraged-positions">
            <h3 className="panel-title">Leveraged positions · {coin.symbol}</h3>
            <Positions positions={portfolio.positions} tickers={tickers} symbol={coin.symbol} onClose={onClosePosition} />
          </section>
          <MyTrades trades={myTrades} symbol={coin.symbol} />
        </div>
        <OrderBook book={book} price={price} change={t.change} />
        <RecentTrades trades={trades} />
      </div>
    </main>
  );
}
