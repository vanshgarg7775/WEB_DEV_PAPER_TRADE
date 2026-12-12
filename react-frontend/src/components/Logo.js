export function LogoMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="7" fill="#FCD535" />
      <path d="M9 22V10h7.5a4.5 4.5 0 0 1 0 9H13" fill="none" stroke="#0b0e11" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19 23l4-4 3 2" fill="none" stroke="#0b0e11" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CoinBadge({ coin, size = 28 }) {
  return (
    <span className="coin-badge" style={{ width: size, height: size, background: coin.color, fontSize: size * 0.42 }}>
      {coin.symbol.slice(0, 1)}
    </span>
  );
}
