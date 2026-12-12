import { useEffect, useRef, useState } from "react";
import { fmtPrice, fmtCompact, fmtQty } from "../lib/market";

const HEIGHT = 420;
const AXIS = 76;
const BOTTOM = 24;

// Hand-made SVG candlestick chart. candles = [{time, open, high, low, close, volume}]
// trades = my filled trades for this coin (shown as B / S markers), orders = my open limit orders (dashed lines)
export default function CandleChart({ candles, trades = [], orders = [] }) {
  const boxRef = useRef(null);
  const [width, setWidth] = useState(800);
  const [hover, setHover] = useState(null);

  useEffect(() => {
    const observer = new ResizeObserver((entries) => setWidth(entries[0].contentRect.width));
    observer.observe(boxRef.current);
    return () => observer.disconnect();
  }, []);

  if (!candles.length) {
    return <div ref={boxRef} className="chart-box chart-empty">Loading chart…</div>;
  }

  const plotW = width - AXIS;
  const priceH = (HEIGHT - BOTTOM) * 0.78;
  const volTop = priceH + 8;
  const volH = HEIGHT - BOTTOM - volTop;
  const max = Math.max(...candles.map((c) => c.high));
  const min = Math.min(...candles.map((c) => c.low));
  const pad = (max - min) * 0.08 || 1;
  const top = max + pad;
  const bottom = min - pad;
  const maxVol = Math.max(...candles.map((c) => c.volume)) || 1;
  const step = plotW / candles.length;
  const bodyW = Math.max(1, step * 0.66);
  const y = (p) => ((top - p) / (top - bottom)) * priceH;
  const ticks = Array.from({ length: 5 }, (_, i) => bottom + ((top - bottom) * (i + 0.5)) / 5);
  const last = candles[candles.length - 1];
  const shown = hover !== null ? candles[hover] : last;

  // Put each of my trades on the candle that was running when it happened.
  const candleMs = candles.length > 1 ? candles[1].time - candles[0].time : 0;
  const markers = trades.map((t) => {
    const ms = Date.parse(t.time);
    const i = candles.findIndex((c) => ms >= c.time && ms < c.time + candleMs);
    return i < 0 ? null : { ...t, i };
  }).filter(Boolean).map((m, n, all) => ({ ...m, stack: all.slice(0, n).filter((o) => o.i === m.i && o.side === m.side).length })); // stack = markers already on this candle
  const visibleOrders = orders.filter((o) => o.price > bottom && o.price < top);

  function onMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const i = Math.floor((e.clientX - rect.left) / step);
    setHover(i >= 0 && i < candles.length ? i : null);
  }

  return (
    <div ref={boxRef} className="chart-box" data-testid="candle-chart">
      <div className="chart-legend mono">
        <span>{new Date(shown.time).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
        <span>O <b className={shown.close >= shown.open ? "up" : "down"}>{fmtPrice(shown.open)}</b></span>
        <span>H <b className={shown.close >= shown.open ? "up" : "down"}>{fmtPrice(shown.high)}</b></span>
        <span>L <b className={shown.close >= shown.open ? "up" : "down"}>{fmtPrice(shown.low)}</b></span>
        <span>C <b className={shown.close >= shown.open ? "up" : "down"}>{fmtPrice(shown.close)}</b></span>
        <span>Vol <b>{fmtCompact(shown.volume)}</b></span>
      </div>
      <svg width={width} height={HEIGHT} onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1="0" x2={plotW} y1={y(t)} y2={y(t)} className="gridline" />
            <text x={plotW + 8} y={y(t) + 4} className="axis-text">{fmtPrice(t)}</text>
          </g>
        ))}
        {candles.map((c, i) => {
          const x = i * step + step / 2;
          const upCandle = c.close >= c.open;
          const color = upCandle ? "#0ecb81" : "#f6465d";
          const bodyTop = y(Math.max(c.open, c.close));
          const bodyH = Math.max(1, Math.abs(y(c.open) - y(c.close)));
          const vh = (c.volume / maxVol) * volH;
          return (
            <g key={c.time}>
              <rect x={x - bodyW / 2} y={volTop + volH - vh} width={bodyW} height={vh} fill={color} opacity="0.3" />
              <line x1={x} x2={x} y1={y(c.high)} y2={y(c.low)} stroke={color} strokeWidth="1" />
              <rect x={x - bodyW / 2} y={bodyTop} width={bodyW} height={bodyH} fill={color} />
            </g>
          );
        })}
        {visibleOrders.map((o) => (
          <g key={o.id} data-testid={`chart-order-${o.id}`}>
            <line x1="0" x2={plotW} y1={y(o.price)} y2={y(o.price)} className={`order-line ${o.side}`} />
            <text x="8" y={y(o.price) - 5} className={`order-label ${o.side}`}>LIMIT {o.side.toUpperCase()} {fmtQty(o.qty)} @ {fmtPrice(o.price)}</text>
          </g>
        ))}
        {markers.map((m) => {
          const x = m.i * step + step / 2;
          const buy = m.side === "buy";
          const cy = buy ? y(candles[m.i].low) + 14 + m.stack * 20 : y(candles[m.i].high) - 14 - m.stack * 20;
          return (
            <g key={m.id} className={`trade-marker ${m.side}`} data-testid={`chart-trade-${m.id}`}>
              <title>{`${m.side.toUpperCase()} ${fmtQty(m.qty)} @ ${fmtPrice(m.price)}`}</title>
              <circle cx={x} cy={cy} r="9" />
              <text x={x} y={cy + 4} textAnchor="middle">{buy ? "B" : "S"}</text>
            </g>
          );
        })}
        <line x1="0" x2={plotW} y1={y(last.close)} y2={y(last.close)} className="last-line" />
        <rect x={plotW} y={y(last.close) - 10} width={AXIS} height="20" fill={last.close >= last.open ? "#0ecb81" : "#f6465d"} />
        <text x={plotW + 6} y={y(last.close) + 4} className="axis-text last">{fmtPrice(last.close)}</text>
        {hover !== null && (
          <line x1={hover * step + step / 2} x2={hover * step + step / 2} y1="0" y2={HEIGHT - BOTTOM} className="crosshair" />
        )}
        {candles.filter((_, i) => i % Math.ceil(candles.length / 6) === 0).map((c) => (
          <text key={c.time} x={candles.indexOf(c) * step} y={HEIGHT - 6} className="axis-text">
            {new Date(c.time).toLocaleString([], { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}
          </text>
        ))}
      </svg>
    </div>
  );
}
