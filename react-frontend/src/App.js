import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import "@/App.css";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Toast from "./components/Toast";
import Home from "./pages/Home";
import Markets from "./pages/Markets";
import Trade from "./pages/Trade";
import Portfolio from "./pages/Portfolio";
import Login from "./pages/Login";
import useAuth from "./hooks/useAuth";
import useTickers from "./hooks/useTickers";
import usePortfolio from "./hooks/usePortfolio";
import { fmtPrice, fmtQty, fmtUsd } from "./lib/market";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

// Shell is re-created whenever the account changes, so each login gets its own portfolio.
function Shell({ auth }) {
  const { tickers, status } = useTickers();
  const { portfolio, loading, loadError, trade, limitOrder, openLeveraged, closeLeveraged, cancel, close, reset } = usePortfolio(auth.token, auth.logout, handleFilled, handleLiquidated);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  async function handleTrade(side, symbol, qty) {
    if (!(qty > 0)) {
      setToast({ id: Date.now(), type: "error", message: "Enter an amount greater than 0" });
      return false;
    }
    const { price, error } = await trade(side, symbol, qty);
    if (error) {
      setToast({ id: Date.now(), type: "error", message: error });
      return false;
    }
    const verb = side === "buy" ? "Bought" : "Sold";
    setToast({ id: Date.now(), type: side, message: `${verb} ${fmtQty(qty)} ${symbol} at ${fmtPrice(price)} USDT` });
    return true;
  }

  function handleFilled(o) {
    setToast({ id: Date.now(), type: o.side, message: `Limit ${o.side} filled: ${fmtQty(o.qty)} ${o.symbol} at ${fmtPrice(o.fillPrice)} USDT` });
  }

  function handleLiquidated(p) {
    setToast({ id: Date.now(), type: "error", message: `${p.symbol} ${p.side} ${p.leverage}x was liquidated at ${fmtPrice(p.closePrice)}` });
  }

  async function handleOpenPosition(side, symbol, qty, leverage) {
    if (!(qty > 0)) {
      setToast({ id: Date.now(), type: "error", message: "Enter an amount greater than 0" });
      return false;
    }
    const { price, error } = await openLeveraged(side, symbol, qty, leverage);
    setToast({ id: Date.now(), type: error ? "error" : side === "long" ? "buy" : "sell", message: error || `${side === "long" ? "Long" : "Short"} ${fmtQty(qty)} ${symbol} ${leverage}x opened at ${fmtPrice(price)}` });
    return !error;
  }

  async function handleClosePosition(id) {
    const { price, pnl, error } = await closeLeveraged(id);
    setToast({ id: Date.now(), type: error ? "error" : pnl >= 0 ? "buy" : "sell", message: error || `Position closed at ${fmtPrice(price)} (${pnl >= 0 ? "+" : ""}${fmtUsd(pnl)} USDT)` });
  }

  async function handleLimitOrder(side, symbol, qty, price) {
    if (!(qty > 0) || !(price > 0)) {
      setToast({ id: Date.now(), type: "error", message: "Enter an amount and a price greater than 0" });
      return false;
    }
    const { error } = await limitOrder(side, symbol, qty, price);
    setToast({ id: Date.now(), type: error ? "error" : side, message: error || `Limit ${side} placed: ${fmtQty(qty)} ${symbol} at ${fmtPrice(price)} USDT` });
    return !error;
  }

  async function handleCancel(id) {
    const { error } = await cancel(id);
    setToast({ id: Date.now(), type: error ? "error" : "buy", message: error || "Order cancelled" });
  }

  // symbol = close that coin's position; no symbol = close every position
  async function handleClose(symbol) {
    const { error, closed } = await close(symbol);
    setToast({ id: Date.now(), type: error ? "error" : "sell", message: error || `Closed ${closed.map((c) => c.symbol).join(", ")} at market price` });
  }

  async function handleReset() {
    await reset();
    setToast({ id: Date.now(), type: "buy", message: "Account reset to 10,000 virtual USDT" });
  }

  const shared = { tickers, status, portfolio };

  const guard = (page) => {
    if (!auth.token) return <Navigate to="/login" replace />;
    if (loading) return <main className="wrap muted" data-testid="account-loading">Loading your account…</main>;
    if (loadError) return <main className="wrap"><div className="unavailable" data-testid="account-error">{loadError}</div></main>;
    return page;
  };

  return (
    <>
        <Navbar balance={portfolio.usdt} status={status} auth={auth} />
        <Routes>
          <Route path="/" element={<Home {...shared} />} />
          <Route path="/markets" element={<Markets {...shared} />} />
          <Route path="/login" element={<Login auth={auth} />} />
          <Route path="/trade" element={<Navigate to="/trade/BTC" replace />} />
          <Route path="/trade/:symbol" element={guard(<Trade {...shared} onTrade={handleTrade} onLimitOrder={handleLimitOrder} onOpenPosition={handleOpenPosition} onClosePosition={handleClosePosition} onCancelOrder={handleCancel} onClose={handleClose} />)} />
          <Route path="/portfolio" element={guard(<Portfolio {...shared} onReset={handleReset} onCancelOrder={handleCancel} onClose={handleClose} onClosePosition={handleClosePosition} />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Footer />
        <Toast toast={toast} />
    </>
  );
}

function App() {
  const auth = useAuth();
  return (
    <div className="App">
      <BrowserRouter>
        <ScrollToTop />
        <Shell key={auth.token || "guest"} auth={auth} />
      </BrowserRouter>
    </div>
  );
}

export default App;
