import React, { useEffect, useLayoutEffect, useState } from 'react';
import { Mascot } from './Mascot';

export interface TourStep {
  target: string; // CSS selector of the thing being pointed at
  text: string;
}

interface TourProps {
  steps: TourStep[];
  onDone: () => void;
}

const GAP = 12;
const CARD_W = 320;

// First-visit tour: the mascot points at one thing at a time, in plain words.
export const Tour: React.FC<TourProps> = ({ steps, onDone }) => {
  const [i, setI] = useState(0);
  const [box, setBox] = useState<DOMRect | null>(null);
  const step = steps[i];
  const last = i === steps.length - 1;

  useLayoutEffect(() => {
    const measure = () => {
      const r = document.querySelector(step.target)?.getBoundingClientRect() ?? null;
      setBox((b) => (b && r && b.x === r.x && b.y === r.y && b.width === r.width && b.height === r.height ? b : r));
    };
    measure();
    // the canvas fits itself to the screen just after load, and cards can move under the ring: keep it in step
    const t = window.setInterval(measure, 200);
    return () => window.clearInterval(t);
  }, [step.target]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDone();
      if (e.key === 'ArrowRight') last ? onDone() : setI((n) => n + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [last, onDone]);

  // Place the card beside the target: right if there is room, else left, else below; always on screen.
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let left = vw / 2 - CARD_W / 2;
  let top = vh / 2 - 80;
  if (box) {
    if (box.right + GAP + CARD_W <= vw - GAP) left = box.right + GAP;
    else if (box.left - GAP - CARD_W >= GAP) left = box.left - GAP - CARD_W;
    else left = box.left;
    top = box.right + GAP + CARD_W <= vw - GAP || box.left - GAP - CARD_W >= GAP ? box.top : box.bottom + GAP;
    left = Math.min(Math.max(GAP, left), vw - CARD_W - GAP);
    top = Math.min(Math.max(GAP, top), vh - 180);
  }

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label="Quick tour">
      {box && <div className="tour-ring" style={{ left: box.left - 4, top: box.top - 4, width: box.width + 8, height: box.height + 8 }} />}
      <div className="tour-card" style={{ left, top, width: CARD_W }}>
        <Mascot pose="explain" size={56} />
        <div className="tour-body">
          <p className="tour-text">{step.text}</p>
          <div className="tour-actions">
            <span className="tour-count">
              {i + 1} of {steps.length}
            </span>
            <button className="btn btn-sm" onClick={onDone}>
              Skip
            </button>
            <button className="btn btn-sm btn-primary" onClick={() => (last ? onDone() : setI(i + 1))} autoFocus>
              {last ? 'Start' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
