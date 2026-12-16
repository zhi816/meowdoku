/** The Purrquilt mark: a 2×2 quilt block with cat ears and a sleepy face. */
export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M12 22 L10 4 L27 15Z" fill="#f7b9c6" stroke="#4a3328" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M52 22 L54 4 L37 15Z" fill="#aedcc8" stroke="#4a3328" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M14 18 L13 9 L21 14Z" fill="#f2a7b5" />
      <path d="M50 18 L51 9 L43 14Z" fill="#f2a7b5" />
      <rect x="6" y="13" width="52" height="46" rx="14" fill="#fffaf2" stroke="#4a3328" strokeWidth="2.4" />
      <path d="M8.5 36 H32 V15.5 H20 Q8.5 15.5 8.5 27Z" fill="#f7b9c6" />
      <path d="M32 15.5 H44 Q55.5 15.5 55.5 27 V36 H32Z" fill="#f8d899" />
      <path d="M8.5 36 H32 V56.5 H20 Q8.5 56.5 8.5 45Z" fill="#c0c6f2" />
      <path d="M32 36 H55.5 V45 Q55.5 56.5 44 56.5 H32Z" fill="#aedcc8" />
      <path d="M32 15.5 V56.5 M8.5 36 H55.5" stroke="#4a3328" strokeWidth="2" strokeOpacity=".55" />
      <rect x="11" y="18" width="42" height="36" rx="10" fill="none" stroke="#fffaf2" strokeWidth="1.4" strokeDasharray="3 2.4" />
      <path d="M21 33 Q24 30 27 33 M37 33 Q40 30 43 33" stroke="#3a2c2e" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M30.2 38.5 Q32 37.6 33.8 38.5 Q33.2 40.2 32 40.5 Q30.8 40.2 30.2 38.5Z" fill="#f08a9c" />
      <path d="M28 41.5 Q30 44 32 41.4 Q34 44 36 41.5" stroke="#3a2c2e" strokeWidth="1.8" fill="none" strokeLinecap="round" />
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
