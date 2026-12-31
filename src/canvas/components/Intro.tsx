import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { PERSONA, TRIP } from '../data/story';
import { Mascot } from './Mascot';

// First visit: the problem types itself out on a full screen, then the player lands in Level 1.
// Any key or click finishes the typing at once; with reduced motion it is all there from the start.
// Every character is laid out from the start and only its visibility changes, and the caret takes no
// space, so no letter or line break ever moves while it types.

const LINES = [
  '9:59 AM.',
  `${PERSONA.name} needs one berth on tomorrow’s ${TRIP.train} to ${TRIP.to}. Tatkal booking opens at 10.`,
  'At 10:00, lakhs of people press Book in the same second.',
  `The booking site, ${TRIP.site}, runs on one server.`,
  'Keep it alive. Break it first, then fix it.'
];
const CHAR_MS = 28; // about 35 characters a second, close to reading speed
const LINE_PAUSE_MS = 520; // a beat between lines, as if the next thought starts

// when each character appears, in ms from the start (index = characters shown so far)
const DUE: number[] = [];
LINES.reduce((t, line) => {
  for (let i = 0; i < line.length; i++) DUE.push(t + i * CHAR_MS);
  return t + line.length * CHAR_MS + LINE_PAUSE_MS;
}, CHAR_MS);

// a line as words that never break, each made of one span per character
const Line: React.FC<{ text: string; shown: number; caret: boolean }> = React.memo(({ text, shown, caret }) => {
  let at = 0;
  return (
    <>
      {text.split(' ').map((word, w) => {
        const start = at;
        at += word.length + 1;
        return (
          <React.Fragment key={w}>
            {w > 0 && ' '}
            <span className="intro-word">
              {[...word].map((ch, i) => {
                const n = start + i;
                // the caret sits after the last typed character (a space counts for the word before it)
                const last = caret && (n === shown - 1 || (n === shown - 2 && text[shown - 1] === ' '));
                return (
                  <span key={i} className={`${n < shown ? '' : 'intro-rest'} ${last ? 'intro-caret' : ''}`}>
                    {ch}
                  </span>
                );
              })}
            </span>
          </React.Fragment>
        );
      })}
    </>
  );
});

export const Intro: React.FC<{ onStart: () => void; touch?: boolean }> = ({ onStart, touch }) => {
  const reduce = useMemo(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false, []);
  const total = useMemo(() => LINES.reduce((n, l) => n + l.length, 0), []);
  const [shown, setShown] = useState(reduce ? total : 0);
  const done = shown >= total;
  const startRef = useRef<HTMLButtonElement>(null);

  // Type by the clock, once per frame, so a slow phone keeps the pace instead of stuttering.
  // Wait for the fonts first (at most 1 s): a font swapping in halfway would move every line.
  useEffect(() => {
    if (done) return;
    let raf = 0;
    let off = false;
    const begin = () => {
      if (off || raf) return;
      const t0 = performance.now();
      const tick = () => {
        const t = performance.now() - t0;
        const n = DUE.findIndex((due) => due > t);
        setShown((prev) => Math.max(prev, n < 0 ? total : n));
        if (n >= 0) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const cap = window.setTimeout(begin, 1000);
    document.fonts?.ready.then(begin, begin);
    return () => {
      off = true;
      window.clearTimeout(cap);
      cancelAnimationFrame(raf);
    };
  }, [done, total]);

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
                <Line text={line} shown={n} caret={typing} />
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
        <p className={`intro-skip ${done ? 'is-out' : ''}`}>{touch ? 'Tap to skip' : 'Press any key to skip'}</p>
      </div>
    </div>
  );
};
