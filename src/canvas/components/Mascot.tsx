import React from 'react';

// Placeholder mascot: a small server box with a face. One SVG, colours from tokens,
// so it can be redrawn later without touching the screens that use it (see GAMES.md).
export const Mascot: React.FC<{ mood?: 'cheer' | 'idle'; size?: number }> = ({ mood = 'idle', size = 64 }) => (
  <svg className={`mascot is-${mood}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    {/* arms: raised when cheering */}
    {mood === 'cheer' ? (
      <>
        <path className="mascot-arm" d="M14 34 L6 20" />
        <path className="mascot-arm" d="M50 34 L58 20" />
      </>
    ) : (
      <>
        <path className="mascot-arm" d="M14 38 L8 46" />
        <path className="mascot-arm" d="M50 38 L56 46" />
      </>
    )}
    <rect className="mascot-body" x="14" y="16" width="36" height="40" rx="8" />
    <line className="mascot-slot" x1="20" y1="46" x2="44" y2="46" />
    <line className="mascot-slot" x1="20" y1="51" x2="36" y2="51" />
    <circle className="mascot-led" cx="44" cy="51" r="2" />
    {/* face */}
    <circle className="mascot-eye" cx="26" cy="30" r="3" />
    <circle className="mascot-eye" cx="38" cy="30" r="3" />
    {mood === 'cheer' ? <path className="mascot-mouth" d="M26 37 Q32 43 38 37" /> : <path className="mascot-mouth" d="M27 38 L37 38" />}
  </svg>
);
