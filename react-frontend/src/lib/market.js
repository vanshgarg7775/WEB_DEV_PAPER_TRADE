export const REST = "https://data-api.binance.vision/api/v3";
export const WS = "wss://data-stream.binance.vision/stream?streams=";
export const START_BALANCE = 10000;
export const FEE = 0.001;
export const MAX_LEVERAGE = 125;
export const MAINTENANCE = 0.005; // same value as express-server/trading.js

// Price at which a leveraged position is liquidated.
export const liqPrice = (side, entry, leverage) =>
  side === "long" ? entry * (1 - 1 / leverage + MAINTENANCE) : entry * (1 + 1 / leverage - MAINTENANCE);

// Unrealised profit/loss of an open leveraged position at the current price.
export const positionPnl = (p, mark) => (p.side === "long" ? mark - p.entry : p.entry - mark) * p.qty;

export const COINS = [
  { symbol: "BTC", name: "Bitcoin", color: "#f7931a" },
  { symbol: "ETH", name: "Ethereum", color: "#627eea" },
  { symbol: "BNB", name: "BNB", color: "#f3ba2f" },
  { symbol: "SOL", name: "Solana", color: "#14f195" },
  { symbol: "XRP", name: "XRP", color: "#8a96a8" },
  { symbol: "DOGE", name: "Dogecoin", color: "#c2a633" },
  { symbol: "ADA", name: "Cardano", color: "#3468d1" },
  { symbol: "AVAX", name: "Avalanche", color: "#e84142" },
  { symbol: "TRX", name: "TRON", color: "#ff060a" },
  { symbol: "LINK", name: "Chainlink", color: "#2a5ada" },
  { symbol: "DOT", name: "Polkadot", color: "#e6007a" },
  { symbol: "LTC", name: "Litecoin", color: "#a6a9aa" },
  { symbol: "NEAR", name: "NEAR Protocol", color: "#00c08b" },
  { symbol: "UNI", name: "Uniswap", color: "#ff007a" },
  { symbol: "SHIB", name: "Shiba Inu", color: "#ffa409" },
  { symbol: "PEPE", name: "Pepe", color: "#4c9540" },
];

export const pair = (symbol) => `${symbol}USDT`;
export const findCoin = (symbol) => COINS.find((c) => c.symbol === symbol) || COINS[0];

export async function getJSON(path) {
  const res = await fetch(REST + path);
  if (!res.ok) throw new Error("Request failed");
  return res.json();
}

export function decimalsFor(price) {
  if (price >= 100) return 2;
  if (price >= 1) return 4;
  if (price >= 0.01) return 5;
  return 8;
}

const SUBSCRIPT = "₀₁₂₃₄₅₆₇₈₉";

// Very small prices (PEPE etc.): 0.00000362 -> 0.0₅362 (the small digit = number of zeros), like Binance.
function fmtTiny(price) {
  const [mantissa, exp] = Number(price).toExponential(3).split("e");
  const zeros = -Number(exp) - 1;
  const digits = mantissa.replace(".", "").replace(/0+$/, "");
  const sub = String(zeros).split("").map((d) => SUBSCRIPT[d]).join("");
  return `0.0${sub}${digits}`;
}

export function fmtPrice(price) {
  if (!price && price !== 0) return "--";
  if (price > 0 && price < 0.0001) return fmtTiny(price);
  const d = decimalsFor(price);
  return Number(price).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
}

export function fmtUsd(value, digits = 2) {
  return Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function fmtQty(value) {
  const v = Number(value || 0);
  if (v >= 1000) return v.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return v.toLocaleString("en-US", { maximumFractionDigits: 6 });
}

export function fmtCompact(value) {
  const v = Number(value || 0);
  if (v >= 1e9) return (v / 1e9).toFixed(2) + "B";
  if (v >= 1e6) return (v / 1e6).toFixed(2) + "M";
  if (v >= 1e3) return (v / 1e3).toFixed(2) + "K";
  return v.toFixed(2);
}

export function fmtPct(value) {
  const v = Number(value || 0);
  return (v > 0 ? "+" : "") + v.toFixed(2) + "%";
}
