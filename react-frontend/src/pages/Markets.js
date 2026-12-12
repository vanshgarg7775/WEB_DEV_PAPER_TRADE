import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CoinBadge } from "../components/Logo";
import PriceFlash from "../components/PriceFlash";
import Unavailable from "../components/Unavailable";
import { COINS, fmtCompact, fmtPct, fmtPrice, pair } from "../lib/market";

const COLUMNS = [
  { key: "symbol", label: "Pair" },
  { key: "price", label: "Price" },
  { key: "change", label: "24h Change" },
  { key: "high", label: "24h High", hide: true },
  { key: "low", label: "24h Low", hide: true },
  { key: "quoteVolume", label: "24h Volume", hide: true },
];

export default function Markets({ tickers, status }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState({ key: "quoteVolume", dir: -1 });

  const q = query.trim().toLowerCase();
  const rows = COINS
    .filter((c) => c.symbol.toLowerCase().includes(q) || c.name.toLowerCase().includes(q))
    .map((coin) => ({ coin, t: tickers[pair(coin.symbol)] || {} }))
    .sort((a, b) => {
      const va = sort.key === "symbol" ? a.coin.symbol : a.t[sort.key] || 0;
      const vb = sort.key === "symbol" ? b.coin.symbol : b.t[sort.key] || 0;
      return (va > vb ? 1 : va < vb ? -1 : 0) * sort.dir;
    });

  const toggleSort = (key) => setSort((s) => ({ key, dir: s.key === key ? -s.dir : -1 }));

  return (
    <main className="wrap page" data-testid="markets-page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Markets</h1>
          <p className="muted">Live prices for {COINS.length} popular crypto pairs, quoted in USDT.</p>
        </div>
        <input className="search" placeholder="Search coin" value={query} onChange={(e) => setQuery(e.target.value)} data-testid="markets-search-input" />
      </div>
      <Unavailable status={status} />
      <div className="dtable" data-testid="markets-table">
        <div className="t-row t-head">
          {COLUMNS.map((c) => (
            <button key={c.key} className={c.hide ? "hide-sm" : ""} onClick={() => toggleSort(c.key)} data-testid={`sort-${c.key}`}>
              {c.label} {sort.key === c.key ? (sort.dir === 1 ? "↑" : "↓") : ""}
            </button>
          ))}
          <span className="hide-sm" />
        </div>
        {rows.map(({ coin, t }) => (
          <div className="t-row" key={coin.symbol} onClick={() => navigate(`/trade/${coin.symbol}`)} data-testid={`market-row-${coin.symbol}`}>
            <span className="coin-cell"><CoinBadge coin={coin} /><span><b>{coin.symbol}<small>/USDT</small></b><small>{coin.name}</small></span></span>
            <PriceFlash value={t.price} className="mono">{fmtPrice(t.price)}</PriceFlash>
            <span className={`mono ${t.change >= 0 ? "up" : "down"}`}>{t.price ? fmtPct(t.change) : "--"}</span>
            <span className="mono hide-sm">{fmtPrice(t.high)}</span>
            <span className="mono hide-sm">{fmtPrice(t.low)}</span>
            <span className="mono hide-sm">{t.price ? fmtCompact(t.quoteVolume) : "--"}</span>
            <span className="hide-sm"><span className="btn-small">Trade</span></span>
          </div>
        ))}
        {!rows.length && <p className="muted empty">No coins match “{query}”.</p>}
      </div>
    </main>
  );
}
