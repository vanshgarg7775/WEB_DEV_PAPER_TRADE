import { useEffect, useState } from "react";
import { COINS, WS, getJSON, pair } from "../lib/market";

function fromRest(t) {
  return {
    price: +t.lastPrice,
    open: +t.openPrice,
    high: +t.highPrice,
    low: +t.lowPrice,
    volume: +t.volume,
    quoteVolume: +t.quoteVolume,
    change: +t.priceChangePercent,
  };
}

function fromStream(d) {
  const price = +d.c;
  const open = +d.o;
  return {
    price,
    open,
    high: +d.h,
    low: +d.l,
    volume: +d.v,
    quoteVolume: +d.q,
    change: open ? ((price - open) / open) * 100 : 0,
  };
}

// Live 24h stats for every coin: one REST load, then a WebSocket stream.
export default function useTickers() {
  const [tickers, setTickers] = useState({});
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const symbols = encodeURIComponent(JSON.stringify(COINS.map((c) => pair(c.symbol))));
    const load = () =>
      getJSON(`/ticker/24hr?symbols=${symbols}`)
        .then((list) => {
          const map = {};
          (Array.isArray(list) ? list : []).forEach((t) => { map[t.symbol] = fromRest(t); });
          setTickers((prev) => ({ ...prev, ...map }));
          setStatus("live");
        })
        .catch(() => setStatus((s) => (s === "live" ? s : "error")));
    load();
    const poll = setInterval(load, 20000);

    const streams = COINS.map((c) => pair(c.symbol).toLowerCase() + "@miniTicker").join("/");
    const ws = new WebSocket(WS + streams);
    ws.onmessage = (event) => {
      const d = JSON.parse(event.data)?.data;
      if (!d?.s) return;
      setTickers((prev) => ({ ...prev, [d.s]: fromStream(d) }));
      setStatus("live");
    };

    return () => {
      clearInterval(poll);
      ws.close();
    };
  }, []);

  return { tickers, status };
}
