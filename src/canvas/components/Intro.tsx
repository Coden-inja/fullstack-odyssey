import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { PERSONA, TRIP } from '../data/story';
import { Mascot } from './Mascot';

// First visit: the problem types itself out on a full screen, then the player lands in Level 1.
// Any key or click finishes the typing at once; with reduced motion it is all there from the start.

const LINES = [
  '9:59 AM.',
  `${PERSONA.name} needs one berth on tomorrow’s ${TRIP.train} to ${TRIP.to}. Tatkal booking opens at 10.`,
  'At 10:00, lakhs of people press Book in the same second.',
  `The booking site, ${TRIP.site}, runs on one server.`,
  'Keep it alive. Break it first, then fix it.'
];
const CHAR_MS = 28; // about 35 characters a second, close to reading speed
const LINE_PAUSE_MS = 520; // a beat between lines, as if the next thought starts

export const Intro: React.FC<{ onStart: () => void }> = ({ onStart }) => {
  const reduce = useMemo(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false, []);
  const total = useMemo(() => LINES.reduce((n, l) => n + l.length, 0), []);
  const [shown, setShown] = useState(reduce ? total : 0);
  const done = shown >= total;
  const startRef = useRef<HTMLButtonElement>(null);

  // type one character at a time, pausing at the end of each line
  useEffect(() => {
    if (done) return;
    let end = 0;
    const atLineEnd = LINES.some((l) => ((end += l.length), end === shown));
    const t = window.setTimeout(() => setShown((n) => n + 1), shown > 0 && atLineEnd ? LINE_PAUSE_MS : CHAR_MS);
    return () => window.clearTimeout(t);
  }, [shown, done]);

  useEffect(() => {
    if (done) startRef.current?.focus();
  }, [done]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab') return;
      if (!done) {
        e.preventDefault();
        setShown(total);
      } else if (e.key === 'Escape') onStart();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [done, total, onStart]);

  let left = shown;
  return (
    <div className="intro" role="dialog" aria-modal="true" aria-label="Tatkal Rush" onMouseDown={() => !done && setShown(total)}>
      <div className="intro-inner">
        <p className="sr-only">{LINES.join(' ')}</p>
        <div className="intro-text" aria-hidden>
          {LINES.map((line, i) => {
            const n = Math.max(0, Math.min(line.length, left));
            const typing = left > 0 && left <= line.length && !done;
            left -= line.length;
            return (
              <p key={i} className={i === 0 ? 'intro-time' : i === LINES.length - 1 ? 'intro-last' : 'intro-line'}>
                {line.slice(0, n)}
                {typing && <span className="intro-caret" />}
                {/* the rest is laid out but invisible, so nothing reflows while it types */}
                <span className="intro-rest">{line.slice(n)}</span>
              </p>
            );
          })}
        </div>
        <div className={`intro-foot ${done ? 'is-in' : ''}`}>
          <Mascot pose="explain" size={72} />
          <button ref={startRef} className="btn btn-primary" onClick={onStart} tabIndex={done ? 0 : -1}>
            Start Level 1 <ArrowRight size={16} />
          </button>
        </div>
        <p className={`intro-skip ${done ? 'is-out' : ''}`}>Press any key to skip</p>
      </div>
    </div>
  );
};
