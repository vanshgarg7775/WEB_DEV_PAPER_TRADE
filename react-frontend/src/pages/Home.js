import { Link } from "react-router-dom";
import TickerTape from "../components/TickerTape";
import { CoinBadge } from "../components/Logo";
import PriceFlash from "../components/PriceFlash";
import Unavailable from "../components/Unavailable";
import HeroGraphic from "../components/HeroGraphic";
import Typewriter from "../components/Typewriter";
import CountUp from "../components/CountUp";
import ScrollWords from "../components/ScrollWords";
import TerminalDemo from "../components/TerminalDemo";
import { COINS, fmtCompact, fmtPct, fmtPrice, fmtUsd, pair, START_BALANCE } from "../lib/market";

function MoverCard({ title, list, testId, showVolume }) {
  return (
    <div className="mover-card reveal" data-testid={testId}>
      <h3>{title}</h3>
      {list.map(({ coin, t }) => (
        <Link to={`/trade/${coin.symbol}`} className="mover-row" key={coin.symbol}>
          <span className="coin-cell"><CoinBadge coin={coin} size={22} /><b>{coin.symbol}</b></span>
          <span className="mono">{fmtPrice(t.price)}</span>
          <span className={`mono ${showVolume ? "" : t.change >= 0 ? "up" : "down"}`}>
            {showVolume ? fmtCompact(t.quoteVolume) : fmtPct(t.change)}
          </span>
        </Link>
      ))}
      {!list.length && <p className="muted">Waiting for live prices…</p>}
    </div>
  );
}

const STEPS = [
  { n: "01", title: "Get 10,000 virtual USDT", text: "Create a free 15-digit key and get a practice wallet. No email, no password, no card, no risk." },
  { n: "02", title: "Trade on live prices", text: "Buy and sell real crypto pairs at the current market price, streamed live." },
  { n: "03", title: "Track your profit & loss", text: "Watch your holdings move with the market and learn what works — and what doesn't." },
];

// Splits a sentence into words that fade in one after another (CSS: .reveal-word).
function RevealWords({ children, start = 0.3, step = 0.2 }) {
  return children.split(" ").map((word, i) => (
    <span key={i} className="reveal-word" style={{ animationDelay: `${start + i * step}s` }}>{word}&nbsp;</span>
  ));
}

const TYPED_WORDS = ["Bitcoin", "Ethereum", "Solana", "Dogecoin", "XRP"];
const CTA_WORDS = ["trade", "buy", "sell", "limit order"];
const MARQUEE = ["Bitcoin", "Ethereum", "Solana", "Dogecoin", "XRP", "Cardano", "Polkadot", "Avalanche", "Pepe", "Litecoin"];

export default function Home({ tickers, status }) {
  const rows = COINS.map((coin) => ({ coin, t: tickers[pair(coin.symbol)] })).filter((r) => r.t);
  const byChange = [...rows].sort((a, b) => b.t.change - a.t.change);
  const featured = rows.slice(0, 4);

  return (
    <main data-testid="home-page">
      <TickerTape tickers={tickers} />
      <div className="hero-bg">
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">Risk-free crypto practice</span>
          <h1 className="hero-title" data-testid="hero-title">
            <span className="line"><RevealWords start={0.3}>Trade live markets.</RevealWords></span>
            <span className="line"><RevealWords start={1.0}>Risk</RevealWords><span className="reveal-word" style={{ animationDelay: "1.2s" }}><em>zero&nbsp;</em></span><RevealWords start={1.4}>dollars.</RevealWords></span>
          </h1>
          <p className="hero-type" data-testid="hero-type-line">Practise trading <Typewriter words={TYPED_WORDS} startDelay={1800} /></p>
          <p className="hero-sub">
            PaperTrade streams real crypto prices and gives you {fmtUsd(START_BALANCE, 0)} virtual USDT to practise buying, selling and reading charts — before you ever put real money on the line.
          </p>
          <div className="hero-ctas">
            <Link to="/trade/BTC" className="btn-primary" data-testid="hero-start-trading">Start trading</Link>
            <Link to="/markets" className="btn-ghost" data-testid="hero-view-markets">View markets</Link>
          </div>
          <div className="hero-stats">
            <div><CountUp className="mono" to={START_BALANCE} testId="stat-balance" /><span>Starting virtual USDT</span></div>
            <div><CountUp className="mono" to={COINS.length} testId="stat-pairs" /><span>Live pairs</span></div>
            <div><CountUp className="mono" to={0.1} decimals={1} suffix="%" testId="stat-fee" /><span>Practice fee</span></div>
          </div>
        </div>
        <div className="hero-visual">
          <HeroGraphic btc={tickers[pair("BTC")]} />
        <div className="hero-board" data-testid="hero-live-board">
          <div className="board-head"><span>Popular</span><span className="muted">24h</span></div>
          {featured.map(({ coin, t }) => (
            <Link to={`/trade/${coin.symbol}`} className="board-row" key={coin.symbol}>
              <span className="coin-cell"><CoinBadge coin={coin} /><span><b>{coin.symbol}</b><small>{coin.name}</small></span></span>
              <PriceFlash value={t.price} className="mono">${fmtPrice(t.price)}</PriceFlash>
              <span className={`chip ${t.change >= 0 ? "up-bg" : "down-bg"} mono`}>{fmtPct(t.change)}</span>
            </Link>
          ))}
          {!featured.length && <p className="muted">Connecting to live prices…</p>}
          <Link to="/markets" className="board-more">View all {COINS.length} markets →</Link>
        </div>
        </div>
      </section>
      </div>
      <div className="marquee" data-testid="coin-marquee" aria-hidden="true">
        <div className="marquee-track">
          {[...MARQUEE, ...MARQUEE].map((name, i) => <span key={i}>{name}<em>◆</em></span>)}
        </div>
      </div>
      <div className="wrap"><Unavailable status={status} /></div>

      <section className="wrap section">
        <h2 className="section-title"><ScrollWords>Market highlights</ScrollWords></h2>
        <div className="movers">
          <MoverCard title="Top Gainers" list={byChange.slice(0, 5)} testId="card-top-gainers" />
          <MoverCard title="Top Losers" list={byChange.slice(-5).reverse()} testId="card-top-losers" />
          <MoverCard title="Highest Volume" list={[...rows].sort((a, b) => b.t.quoteVolume - a.t.quoteVolume).slice(0, 5)} testId="card-top-volume" showVolume />
        </div>
      </section>

      <section className="wrap section demo-section">
        <div className="demo-copy">
          <h2 className="section-title"><ScrollWords>See an order in action</ScrollWords></h2>
          <p>Market orders fill instantly. Limit orders wait in the background and fill the moment the live price reaches yours — all with virtual money.</p>
        </div>
        <TerminalDemo />
      </section>

      <section className="wrap section">
        <h2 className="section-title"><ScrollWords>How paper trading works</ScrollWords></h2>
        <div className="steps">
          {STEPS.map((s) => (
            <div className="step reveal" key={s.n}>
              <span className="step-n mono">{s.n}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
        <div className="cta-band">
          <h2>Ready to place your first practice <Typewriter words={CTA_WORDS} testId="cta-typewriter" /></h2>
          <Link to="/trade/BTC" className="btn-primary" data-testid="cta-trade-now">Trade BTC now</Link>
        </div>
      </section>
    </main>
  );
}
