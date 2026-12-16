/** The Purrquilt mark: a 2×2 quilt block with doodle ears and a dot-eyed face. */
export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M11 24 L13 6.5 Q14 5 15.5 6 L28 16" fill="#e8d3a9" stroke="#2b2622" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M53 24 L51 6.5 Q50 5 48.5 6 L36 16" fill="#b9c8a5" stroke="#2b2622" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      <rect x="6" y="14" width="52" height="45" rx="9" fill="#fbf9f4" />
      <path d="M7.5 36.5 H32 V15.5 H15 Q7.5 15.5 7.5 23Z" fill="#e8d3a9" />
      <path d="M32 15.5 H49 Q56.5 15.5 56.5 23 V36.5 H32Z" fill="#b9c8a5" />
      <path d="M7.5 36.5 H32 V57.5 H15 Q7.5 57.5 7.5 50Z" fill="#b7cad6" />
      <path d="M32 36.5 H56.5 V50 Q56.5 57.5 49 57.5 H32Z" fill="#f0d77e" />
      <path d="M32 16 V57 M8 36.5 H56" stroke="#2b2622" strokeWidth="1.6" strokeOpacity=".5" />
      <rect x="6" y="14" width="52" height="45" rx="9" fill="none" stroke="#2b2622" strokeWidth="3" pathLength="200" strokeDasharray="44 6 60 7 50 6 27 0" />
      <circle cx="22.5" cy="34" r="2.6" fill="#2b2622" />
      <circle cx="41.5" cy="34" r="2.6" fill="#2b2622" />
      <path d="M28.5 39.5 q1.75 2.2 3.5 0 q1.75 2.2 3.5 0" stroke="#2b2622" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <div className="logo">
      <LogoMark size={38} />
      <div className="logo-text">
        <b>貓咪拼布</b>
        <span>Purrquilt</span>
      </div>
    </div>
  );
}
