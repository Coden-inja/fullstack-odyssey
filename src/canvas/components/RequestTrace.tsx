import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check, X, ArrowRight } from 'lucide-react';
import { Hop } from '../sim/engine';

interface RequestTraceProps {
  hops: Hop[];
  activeIndex: number; // -1 when the run has finished
  running: boolean;
  waiting?: boolean; // step mode: paused after the current hop
  onNext?: () => void;
  startOpen?: boolean;
  touch?: boolean; // no keyboard: don't name a key
}

// The same hops the packets animate, as numbered sentences, revealed one by one
// so the order (request in, query, answer, response out) is never ambiguous.
export const RequestTrace: React.FC<RequestTraceProps> = ({ hops, activeIndex, running, waiting, onNext, startOpen = true, touch }) => {
  const [open, setOpen] = useState(startOpen);
  const listRef = useRef<HTMLOListElement>(null);
  const shown = running ? hops.slice(0, activeIndex + 1) : hops;

  useEffect(() => {
    // Show the newest steps, and only whole ones: the list is sized to exactly the steps that
    // fit at the bottom, so no step is ever cut in half at the top. Older steps stay a scroll away.
    // Scroll the list only: scrollIntoView would also scroll the canvas behind it.
    const list = listRef.current;
    if (!list) return;
    list.style.height = '';
    const max = parseFloat(getComputedStyle(list).maxHeight);
    const total = list.scrollHeight;
    if (!(total > max)) return;
    const base = list.getBoundingClientRect().top - list.scrollTop;
    const tops = [...list.children].map((el) => el.getBoundingClientRect().top - base);
    const first = tops.find((t) => total - t <= max) ?? tops[tops.length - 1];
    list.style.height = `${total - first}px`;
    list.scrollTop = first;
  }, [shown.length, running, open]);

  if (!hops.length) return null;

  return (
    <section className={`trace ${open ? '' : 'is-closed'}`} onMouseDown={(e) => e.stopPropagation()}>
      <button className="trace-head" onClick={() => setOpen((o) => !o)}>
        <span>Request trace</span>
        <span className="trace-count">{running ? `step ${activeIndex + 1} of ${hops.length}` : `${hops.length} steps`}</span>
        <ChevronDown size={16} className="trace-chevron" />
      </button>
      {open && (
        <ol className="trace-list" ref={listRef}>
          {shown.map((h, i) => {
            const isNow = running && i === activeIndex;
            return (
              <li key={i} className={`trace-step ${isNow ? 'is-now' : ''} ${h.isError ? 'is-error' : ''} kind-${h.kind}`}>
                <span className="trace-num">{isNow ? i + 1 : h.isError ? <X size={16} aria-label="failed" /> : <Check size={16} />}</span>
                <span className="trace-text">{h.trace}</span>
              </li>
            );
          })}
        </ol>
      )}
      {waiting && onNext && (
        <div className="trace-next">
          <span>Paused</span>
          <button className="btn btn-primary btn-sm" onClick={onNext}>
            Next <ArrowRight size={16} /> {!touch && <kbd>Space</kbd>}
          </button>
        </div>
      )}
    </section>
  );
};
