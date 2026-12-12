import { MAX_LEVERAGE } from "../lib/market";

const QUICK = [1, 2, 5, 10, 25, 50, 100, MAX_LEVERAGE];

// Slider + quick buttons for choosing leverage (1x = normal spot trading).
export default function LeverageControl({ value, onChange }) {
  return (
    <div className="leverage" data-testid="leverage-control">
      <div className="avail">
        <span>Leverage</span>
        <b className="mono lev-value" data-testid="leverage-value">{value}x</b>
      </div>
      <input type="range" aria-label="Leverage" min="1" max={MAX_LEVERAGE} step="1" value={value} className="lev-slider"
        style={{ "--fill": `${((value - 1) / (MAX_LEVERAGE - 1)) * 100}%` }}
        onChange={(e) => onChange(Number(e.target.value))} data-testid="leverage-slider" />
      <div className="pct-row lev-chips">
        {QUICK.map((n) => (
          <button type="button" key={n} className={n === value ? "on" : ""} onClick={() => onChange(n)} data-testid={`lev-${n}`}>{n}x</button>
        ))}
      </div>
      {value >= 50 && <p className="hint danger" data-testid="leverage-warning">High leverage: a price move of only {(100 / value).toFixed(2)}% can wipe out your margin.</p>}
    </div>
  );
}
