import { fmtPct, fmtPrice } from "../lib/market";

// Pretend candles for the hero picture (not real data): a small repeatable random walk that drifts upward.
function makeCandles(count) {
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let price = 215;
  return Array.from({ length: count }, (_, i) => {
    const open = price;
    const close = open + (rand() - 0.58) * 34 - 2;
    price = close;
    return { i, open, close, high: Math.min(open, close) - rand() * 12 - 3, low: Math.max(open, close) + rand() * 12 + 3 };
  });
}

const CANDLES = makeCandles(24);
const COINS = [
  { label: "BTC", color: "#f7931a", className: "coin-a" },
  { label: "ETH", color: "#627eea", className: "coin-b" },
  { label: "SOL", color: "#14f195", className: "coin-c" },
];

export default function HeroGraphic({ btc }) {
  const line = CANDLES.map((c, i) => `${i === 0 ? "M" : "L"}${20 + i * 20} ${c.close}`).join(" ");

  return (
    <div className="hero-stage" data-testid="hero-graphic" aria-hidden="true">
      <svg viewBox="0 0 520 300" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fcd535" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#fcd535" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[60, 120, 180, 240].map((y) => <line key={y} x1="0" x2="520" y1={y} y2={y} className="stage-grid" />)}
        <path d={`${line} L500 300 L20 300 Z`} fill="url(#areaFill)" className="stage-area" />
        {CANDLES.map((c) => {
          const up = c.close <= c.open; // smaller y = higher price
          const color = up ? "#0ecb81" : "#f6465d";
          return (
            <g key={c.i} className="stage-candle" style={{ "--i": c.i }}>
              <line x1={20 + c.i * 20} x2={20 + c.i * 20} y1={c.high} y2={c.low} stroke={color} strokeWidth="1.5" />
              <rect x={14 + c.i * 20} y={Math.min(c.open, c.close)} width="12" height={Math.max(3, Math.abs(c.open - c.close))} rx="1.5" fill={color} />
            </g>
          );
        })}
        <path d={line} className="stage-line" pathLength="1" />
        <circle cx="500" cy={CANDLES[CANDLES.length - 1].close} r="5" className="stage-dot" />
      </svg>
      {COINS.map((c) => (
        <span key={c.label} className={`stage-coin ${c.className}`} style={{ background: c.color }}>{c.label}</span>
      ))}
      <div className="stage-pill mono">
        <i className="live-pulse" />
        <span>BTC/USDT</span>
        <b>{btc ? fmtPrice(btc.price) : "--"}</b>
        {btc && <em className={btc.change >= 0 ? "up" : "down"}>{fmtPct(btc.change)}</em>}
      </div>
    </div>
  );
}
