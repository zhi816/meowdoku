/** Hand-drawn style stroke icons (original, 24×24). */
const PATHS: Record<string, string> = {
  back: "M15 5l-7 7 7 7",
  close: "M6 6l12 12M18 6L6 18",
  undo: "M9 7L4.5 11.5 9 16M5 11.5h9.5a5 5 0 010 10H12",
  bulb: "M9 18h6M10 21h4M12 3a6 6 0 00-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0012 3z",
  eraser: "M8.5 20H20M4.8 14.6l8.7-8.7a2 2 0 012.8 0l3.3 3.3a2 2 0 010 2.8L13 18.6a4.5 4.5 0 01-3.2 1.4H8.5a2 2 0 01-1.4-.6l-2.3-2.3a1.8 1.8 0 010-2.5zM10 9.5l5.5 5.5",
  home: "M4 11.5L12 4l8 7.5V20a1 1 0 01-1 1h-4.5v-6h-5v6H5a1 1 0 01-1-1z",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  gear: "M12 15.2a3.2 3.2 0 100-6.4 3.2 3.2 0 000 6.4zM19.4 13.5l1.6 1.2-1.8 3.1-1.9-.6a7.6 7.6 0 01-2 1.2L15 20.5h-3.6l-.4-2.1a7.6 7.6 0 01-2-1.2l-1.9.6-1.8-3.1 1.6-1.2a7.7 7.7 0 010-2.6L5.3 9.7l1.8-3.1 1.9.6a7.6 7.6 0 012-1.2l.4-2.1H15l.4 2.1a7.6 7.6 0 012 1.2l1.9-.6 1.8 3.1-1.6 1.2a7.7 7.7 0 010 2.6z",
  lock: "M7 11V8a5 5 0 0110 0v3M6 11h12v9H6z",
  dice: "M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1zM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01",
  check: "M5 12.5l4.5 4.5L19 7.5",
  play: "M8 5.5v13l10.5-6.5z",
  calendar: "M5 6h14v14H5zM5 10h14M9 3.5V7M15 3.5V7",
  flame: "M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.6 3-5.6 3.6-9.3 2.4 1.4 3.3 3.6 3.3 5.3 1-.7 1.7-1.8 1.9-3 2.4 1.8 4.2 4.4 4.2 7.2 0 3.5-2.6 6-6.5 6z",
  timer: "M12 21a8 8 0 100-16 8 8 0 000 16zM12 9v4l2.5 2.5M9.5 2.5h5",
  sparkle: "M12 3l1.8 5.4L19 10l-5.2 1.7L12 17l-1.8-5.3L5 10l5.2-1.6zM18.5 16l.7 2 2 .8-2 .7-.7 2-.8-2-1.9-.7 1.9-.8z",
  trash: "M5 7h14M10 7V4.5h4V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5",
  plus: "M12 5v14M5 12h14",
  restart: "M4.5 12a7.5 7.5 0 102.2-5.3M4.5 4v4h4",
  sound: "M5 9.5h3l4.5-4v13l-4.5-4H5zM16 9a4 4 0 010 6M18.5 6.5a7.5 7.5 0 010 11",
  vibrate: "M8 4h8v16H8zM4 8v8M20 8v8",
  info: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v6M12 7.5h.01",
  paw: "M12 20c-2.6 0-5-1.3-5-3.6 0-2.3 2.3-4.9 5-4.9s5 2.6 5 4.9c0 2.3-2.4 3.6-5 3.6zM6 10.5a1.8 2.2 0 100-.01zM9.5 7a1.8 2.3 0 100-.01zM14.5 7a1.8 2.3 0 100-.01zM18 10.5a1.8 2.2 0 100-.01z",
  cross: "M7 7l10 10M17 7L7 17",
  chevron: "M9 5l7 7-7 7",
  edit: "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4",
  sticker: "M5 4h14a1 1 0 011 1v9l-6 6H5a1 1 0 01-1-1V5a1 1 0 011-1zM14 20v-5a1 1 0 011-1h5M9 10h.01M15 10h.01M9.5 13.5c1.4 1 3.6 1 5 0",
  crown: "M4 18h16M5 16l-1-9 5 4 3-6 3 6 5-4-1 9z",
};

export function Icon({ name, size = 22, stroke = 2, className }: { name: keyof typeof PATHS | string; size?: number; stroke?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d={PATHS[name] ?? ""} />
    </svg>
  );
}

export function StarIcon({ filled = true, size = 16 }: { filled?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 3.2l2.6 5.5 6 .7-4.4 4.1 1.2 6-5.4-3-5.4 3 1.2-6L3.4 9.4l6-.7z"
        fill={filled ? "var(--star)" : "var(--star-off)"}
        stroke={filled ? "var(--star-line)" : "var(--star-off-line)"}
        strokeWidth={1.3}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HeartIcon({ full = true, size = 22 }: { full?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={full ? "heart full" : "heart empty"}>
      <path
        d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0112 7.6a4.3 4.3 0 017.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"
        fill={full ? "var(--heart)" : "var(--heart-off)"}
        stroke={full ? "var(--heart-line)" : "var(--heart-off-line)"}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
    </svg>
  );
}
