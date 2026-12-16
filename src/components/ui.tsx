import { useEffect, type ReactNode } from "react";
import { Icon } from "./Icon";

export function Sheet({
  open,
  onClose,
  children,
  title,
  dismissable = true,
  className,
}: {
  open: boolean;
  onClose?: () => void;
  children: ReactNode;
  title?: string;
  dismissable?: boolean;
  className?: string;
}) {
  useEffect(() => {
    if (!open || !dismissable) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, dismissable, onClose]);
  if (!open) return null;
  return (
    <div className="sheet-wrap" onPointerDown={(e) => e.target === e.currentTarget && dismissable && onClose?.()}>
      <div className={`sheet ${className ?? ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet-grip" />
        {(title || (dismissable && onClose)) && (
          <div className="sheet-head">
            <h2>{title}</h2>
            {dismissable && onClose && (
              <button className="icon-btn ghost" onClick={onClose} aria-label="關閉">
                <Icon name="close" size={20} />
              </button>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button className={`toggle ${on ? "on" : ""}`} role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}>
      <span className="knob" />
    </button>
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  className,
}: {
  value: T;
  options: { value: T; label: ReactNode; aria?: string }[];
  onChange: (v: T) => void;
  className?: string;
}) {
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div className={`segmented ${className ?? ""}`} style={{ ["--count" as string]: options.length, ["--idx" as string]: idx }} role="tablist">
      <span className="seg-pill" />
      {options.map((o) => (
        <button key={String(o.value)} role="tab" aria-selected={o.value === value} aria-label={o.aria} className={o.value === value ? "active" : ""} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Row({ icon, label, hint, children, onClick }: { icon?: string; label: string; hint?: string; children?: ReactNode; onClick?: () => void }) {
  const inner = (
    <>
      {icon && (
        <span className="row-icon">
          <Icon name={icon} size={18} />
        </span>
      )}
      <span className="row-text">
        <span className="row-label">{label}</span>
        {hint && <span className="row-hint">{hint}</span>}
      </span>
      <span className="row-end">{children ?? (onClick ? <Icon name="chevron" size={18} /> : null)}</span>
    </>
  );
  return onClick ? (
    <button className="row" onClick={onClick}>
      {inner}
    </button>
  ) : (
    <div className="row">{inner}</div>
  );
}

export function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
