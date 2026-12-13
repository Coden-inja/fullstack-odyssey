import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check, ArrowRight } from 'lucide-react';
import { Hop } from '../sim/engine';

interface RequestTraceProps {
  hops: Hop[];
  activeIndex: number; // -1 when the run has finished
  running: boolean;
  outcome?: string;
  summary?: string; // why it turned out that way, in words
  waiting?: boolean; // step mode: paused after the current hop
  onNext?: () => void;
}

// The same hops the packets animate, as numbered sentences, revealed one by one
// so the order (request in, query, answer, response out) is never ambiguous.
export const RequestTrace: React.FC<RequestTraceProps> = ({ hops, activeIndex, running, outcome, summary, waiting, onNext }) => {
  const [open, setOpen] = useState(true);
  const listRef = useRef<HTMLOListElement>(null);
  const shown = running ? hops.slice(0, activeIndex + 1) : hops;

  useEffect(() => {
    // while running follow the newest step; once done, show the outcome from its first line
    // scroll the list only: scrollIntoView would also scroll the canvas behind it
    const list = listRef.current;
    const last = list?.lastElementChild as HTMLElement | null;
    if (list && last) list.scrollTop = running ? list.scrollHeight : last.offsetTop - list.offsetTop;
    // scrolled lists fade their top edge, so a step cut in half reads as "more above", not as a broken line
    if (list) list.classList.toggle('is-scrolled', list.scrollTop > 0);
  }, [shown.length, running]);

  if (!hops.length && !outcome) return null;

  return (
    <section className={`trace ${open ? '' : 'is-closed'}`} onMouseDown={(e) => e.stopPropagation()}>
      <button className="trace-head" onClick={() => setOpen((o) => !o)}>
        <span>Request trace</span>
        <span className="trace-count">{running ? `step ${activeIndex + 1} of ${hops.length}` : `${hops.length} steps`}</span>
        <ChevronDown size={16} className="trace-chevron" />
      </button>
      {open && (
        <ol
          className="trace-list"
          ref={listRef}
          onScroll={(e) => e.currentTarget.classList.toggle('is-scrolled', e.currentTarget.scrollTop > 0)}
        >
          {shown.map((h, i) => {
            const isNow = running && i === activeIndex;
            return (
              <li key={i} className={`trace-step ${isNow ? 'is-now' : ''} ${h.isError ? 'is-error' : ''} kind-${h.kind}`}>
                <span className="trace-num">{isNow ? i + 1 : <Check size={16} />}</span>
                <span className="trace-text">{h.trace}</span>
              </li>
            );
          })}
          {!running && outcome && (
            <li className="trace-outcome">
              {outcome}
              {summary && <p className="trace-summary">{summary}</p>}
            </li>
          )}
        </ol>
      )}
      {waiting && onNext && (
        <div className="trace-next">
          <span>Paused</span>
          <button className="btn btn-primary btn-sm" onClick={onNext}>
            Next <ArrowRight size={16} /> <kbd>Space</kbd>
          </button>
        </div>
      )}
    </section>
  );
};
