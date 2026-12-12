import { LogoMark } from "./Logo";

export default function Footer() {
  return (
    <footer className="footer" data-testid="footer">
      <div className="footer-inner">
        <div className="brand"><LogoMark size={22} /><span>Paper<b>Trade</b></span></div>
        <p>Practice only. All balances are virtual — no real money is ever used. Market data from Binance public feed.</p>
        <p className="muted">© {new Date().getFullYear()} PaperTrade</p>
      </div>
    </footer>
  );
}
