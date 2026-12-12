import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { LogoMark } from "./Logo";
import { fmtUsd } from "../lib/market";

const LINKS = [
  { to: "/markets", label: "Markets" },
  { to: "/trade/BTC", label: "Trade" },
  { to: "/portfolio", label: "Portfolio" },
];

export default function Navbar({ balance, status, auth }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="nav" data-testid="navbar">
      <div className="nav-inner">
        <Link to="/" className="brand" data-testid="nav-logo" onClick={() => setOpen(false)}>
          <LogoMark />
          <span>Paper<b>Trade</b></span>
        </Link>
        <nav className={`nav-links ${open ? "open" : ""}`}>
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} data-testid={`nav-${l.label.toLowerCase()}`} onClick={() => setOpen(false)}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="nav-right">
          <span className={`live-dot ${status}`} data-testid="live-status">
            <i /> {status === "live" ? "Live" : status === "error" ? "Offline" : "Connecting"}
          </span>
          {auth.token ? (
            <>
              <Link to="/portfolio" className="nav-balance" data-testid="nav-balance">
                <small>Virtual</small> {fmtUsd(balance)} USDT
              </Link>
              <button className="btn-small" data-testid="nav-logout" onClick={auth.logout}>Log out</button>
            </>
          ) : (
            <Link to="/login" className="btn-small" data-testid="nav-login">Log in</Link>
          )}
          <button className="burger" data-testid="nav-menu-toggle" aria-label="Menu" onClick={() => setOpen(!open)}>
            <span /><span /><span />
          </button>
        </div>
      </div>
    </header>
  );
}
