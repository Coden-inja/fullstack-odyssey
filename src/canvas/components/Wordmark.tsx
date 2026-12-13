import React from 'react';
import sandwich from '../assets/brand/sandwich.png';

// The TodJod logo: "Tod" (break) in ink, "Jod" (join) in the accent, with the mascot standing
// in for the o of Jod. Sized in em, so it scales with the font size of wherever it sits.
export const Wordmark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`wordmark ${className}`} role="img" aria-label="TodJod">
    <span aria-hidden>Tod</span>
    <span className="wordmark-jod" aria-hidden>
      J<img src={sandwich} alt="" className="wordmark-o" draggable={false} />d
    </span>
  </span>
);
