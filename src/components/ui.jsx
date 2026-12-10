// Shared UI pieces: icons, avatars, the stitch path, top bar, bottom sheet.
import { useEffect } from 'react';

const ICONS = {
  back: <path d="M15 18l-6-6 6-6" />,
  speak: (
    <>
      <path d="M11 5L6 9H2v6h4l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
    </>
  ),
  stop: <rect x="7" y="7" width="10" height="10" rx="2" />,
  chat: <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />,
  send: <path d="M5 12h14M13 6l6 6-6 6" />,
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  refresh: <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />,
  wifi: <path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0M12 19h.01" />,
  plus: <path d="M12 5v14M5 12h14" />,
  next: <path d="M9 6l6 6-6 6" />,
  leaf: <path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14M5 19l7-7" />,
  abacus: <path d="M4 4v16M20 4v16M4 8h16M4 16h16M8 6v4M12 6v4M15 14v4M10 14v4" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
    </>
  ),
  check: <path d="M5 12l5 5 9-10" />
};

export function Icon({ name, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

export const AVATARS = [
  { id: 'leaf', label: 'Leaf', bg: '#2F7D4F' },
  { id: 'sun', label: 'Sun', bg: '#E8A317' },
  { id: 'moon', label: 'Moon', bg: '#27358C' },
  { id: 'star', label: 'Star', bg: '#8A5A3B' },
  { id: 'drop', label: 'Drop', bg: '#2C6FA6' },
  { id: 'flower', label: 'Flower', bg: '#A8436B' }
];

export function Avatar({ id = 'leaf', size = 56 }) {
  const a = AVATARS.find((x) => x.id === id) || AVATARS[0];
  const fg = '#FFF4D6';
  const shapes = {
    leaf: (
      <>
        <path d="M20 42c0-14 10-22 24-22 0 14-8 24-22 24" fill="#BFE3CC" />
        <path d="M22 42l14-14" stroke={a.bg} strokeWidth="2.5" strokeLinecap="round" />
      </>
    ),
    sun: (
      <>
        <circle cx="32" cy="32" r="10" fill={fg} />
        <path d="M32 12v6M32 46v6M12 32h6M46 32h6M18 18l4 4M42 42l4 4M46 18l-4 4M22 42l-4 4" stroke={fg} strokeWidth="3" strokeLinecap="round" />
      </>
    ),
    moon: <path d="M38 16a17 17 0 1 0 10 28 14 14 0 0 1-10-28z" fill="#DDE2F7" />,
    star: <path d="M32 14l5.3 11.2 12.2 1.5-9 8.4 2.4 12.1L32 41.3 21.1 47.2l2.4-12.1-9-8.4 12.2-1.5z" fill={fg} />,
    drop: <path d="M32 14c8 10 13 17 13 23a13 13 0 0 1-26 0c0-6 5-13 13-23z" fill="#D6E9F7" />,
    flower: (
      <>
        {[0, 72, 144, 216, 288].map((r) => (
          <ellipse key={r} cx="32" cy="22" rx="6" ry="9" fill="#F7D6E3" transform={`rotate(${r} 32 32)`} />
        ))}
        <circle cx="32" cy="32" r="6" fill="#E8A317" />
      </>
    )
  };
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="32" fill={a.bg} />
      {shapes[a.id]}
    </svg>
  );
}

// The running-stitch page path: done pages solid, current page in haldi, the rest dashed.
export function StitchPath({ total, current, done = {}, label }) {
  const W = 320;
  const pad = 10;
  const step = (W - pad * 2) / Math.max(1, total - 1);
  const xs = Array.from({ length: total }, (_, i) => pad + i * step);
  return (
    <svg className="stitch" viewBox={`0 0 ${W} 20`} preserveAspectRatio="none" role="img" aria-label={label || (current >= 0 ? `Page ${current + 1} of ${total}` : `${Object.values(done).filter(Boolean).length} of ${total} pages read`)}>
      {xs.slice(0, -1).map((x, i) => (
        <path key={i} d={`M${x} 10H${xs[i + 1]}`} stroke={i < current ? '#27358C' : '#9AA3CC'} strokeWidth="3" strokeLinecap="round" strokeDasharray={i < current ? '' : '8 7'} />
      ))}
      {xs.map((x, i) =>
        i === current ? (
          <circle key={i} cx={x} cy="10" r="7" fill="#E8A317" stroke="#27358C" strokeWidth="3" />
        ) : (
          <circle key={i} cx={x} cy="10" r={done[i] ? 7 : 6} fill={done[i] ? '#27358C' : '#FFFFFF'} stroke={done[i] ? '#27358C' : '#9AA3CC'} strokeWidth="2.5" />
        )
      )}
    </svg>
  );
}

export function TopBar({ title, onBack, right }) {
  return (
    <header className="topbar">
      {onBack ? (
        <button type="button" className="iconbtn" onClick={onBack} aria-label="Go back">
          <Icon name="back" />
        </button>
      ) : (
        <span style={{ width: 8 }} />
      )}
      <span className="title">{title}</span>
      {right}
    </header>
  );
}

export function Sheet({ label, onClose, children }) {
  useEffect(() => {
    if (!onClose) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <>
      <div className="scrim" onClick={onClose} aria-hidden="true" />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label}>
        <div className="handle" />
        {children}
      </div>
    </>
  );
}

export function Stitch() {
  return (
    <svg width="100%" height="16" viewBox="0 0 320 16" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 8H320" stroke="#E8A317" strokeWidth="3" strokeLinecap="round" strokeDasharray="12 9" />
      <circle cx="160" cy="8" r="7" fill="#E8A317" />
    </svg>
  );
}
