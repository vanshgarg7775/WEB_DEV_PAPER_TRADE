import { useCallback, useEffect, useRef, useState } from "react";
import { cancelOrder, closePositionById, closePositions, freshPortfolio, getPortfolio, openPosition, placeOrder, resetPortfolio, sendTrade } from "../lib/api";

const POLL_MS = 5000; // how often we re-check the server (limit orders fill there, in the background)

// Virtual wallet of the logged-in account, kept in MySQL by the Express server.
// trade / limitOrder / cancel resolve to { price } (or {}) on success and { error } on failure.
export default function usePortfolio(token, onExpired, onFilled, onLiquidated) {
  const [portfolio, setPortfolio] = useState(freshPortfolio);
  const [loading, setLoading] = useState(Boolean(token));
  const [loadError, setLoadError] = useState("");
  const openIds = useRef(new Set());
  const openPositionIds = useRef(new Set());
  const filledCallback = useRef(onFilled);
  filledCallback.current = onFilled;
  const liquidatedCallback = useRef(onLiquidated);
  liquidatedCallback.current = onLiquidated;

  const refresh = useCallback(async () => {
    try {
      const next = await getPortfolio();
      // An order that was open last time and is now "filled" -> tell the user.
      next.orders.filter((o) => o.status === "filled" && openIds.current.has(o.id)).forEach((o) => filledCallback.current?.(o));
      openIds.current = new Set(next.orders.filter((o) => o.status === "open").map((o) => o.id));
      // A position that was open last time and is now "liquidated" -> tell the user.
      next.positions.filter((p) => p.status === "liquidated" && openPositionIds.current.has(p.id)).forEach((p) => liquidatedCallback.current?.(p));
      openPositionIds.current = new Set(next.positions.filter((p) => p.status === "open").map((p) => p.id));
      setPortfolio(next);
      setLoadError("");
    } catch (err) {
      if (err.status === 401) onExpired();
      else setLoadError(err.message);
    }
  }, [onExpired]);

  useEffect(() => {
    if (!token) return undefined;
    refresh().finally(() => setLoading(false));
    const timer = setInterval(refresh, POLL_MS);
    return () => clearInterval(timer);
  }, [token, refresh]);

  // Runs an API call, then reloads the portfolio. Returns the API result or { error }.
  async function act(call) {
    try {
      const result = await call();
      await refresh();
      return result;
    } catch (err) {
      if (err.status === 401) onExpired();
      return { error: err.message };
    }
  }

  return {
    portfolio, loading, loadError,
    trade: (side, symbol, qty) => act(() => sendTrade(side, symbol, qty)),
    limitOrder: (side, symbol, qty, price) => act(() => placeOrder(side, symbol, qty, price)),
    cancel: (id) => act(() => cancelOrder(id)),
    openLeveraged: (side, symbol, qty, leverage) => act(() => openPosition(side, symbol, qty, leverage)),
    closeLeveraged: (id) => act(() => closePositionById(id)),
    close: (symbol) => act(() => closePositions(symbol)),
    reset: () => act(resetPortfolio),
  };
}
