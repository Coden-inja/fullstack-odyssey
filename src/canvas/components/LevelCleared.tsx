import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { LevelDefinition } from '../types';
import { JOURNEY } from '../data/journey';
import { LiquidTicket } from './Ticket';
import { Mascot } from './Mascot';

export interface RunSummary {
  status: number;
  latencyMs: number;
  servedBy?: string; // display name
}

interface LevelClearedProps {
  level: LevelDefinition;
  next?: LevelDefinition;
  firstFail?: RunSummary; // the first request that went wrong, if any
  win?: RunSummary; // the request that cleared the level
  before: number; // levels cleared before this one (the ticket's old status)
  after: number; // levels cleared now
  total: number;
  onNext: () => void;
  onStay: () => void;
  onTicket: () => void; // last level: open the confirmed ticket
}

const fmtMs = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms)} ms`);
const fmtStatus = (s: number) => (s === 200 ? '200 OK' : s === 0 ? 'no answer' : String(s));

// The page between two levels: what the player just learned, where they will meet it
// for real, Bukesh's ticket moving up the waitlist, and what comes next.
export const LevelCleared: React.FC<LevelClearedProps> = ({ level, next, firstFail, win, before, after, total, onNext, onStay, onTicket }) => {
  const takeaway = JOURNEY[level.levelNumber - 1];
  const moved = after !== before;
  const [dropped, setDropped] = useState(!moved);
  const go = next ? onNext : onTicket;
  const left = total - after;
  const leftText = `${left} more ${left === 1 ? 'level' : 'levels'} to a confirmed berth.`;

  useEffect(() => {
    if (!moved) return;
    const t = window.setTimeout(() => setDropped(true), 700);
    return () => window.clearTimeout(t);
  }, [moved]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onStay();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStay]);

  return (
    <div className="bridge" role="dialog" aria-modal="true" aria-labelledby="bridge-title">
      <div className="bridge-inner">
        <header className="bridge-head">
          <Mascot pose="congrats" size={112} />
          <div>
            <p className="bridge-meta">
              Level {level.levelNumber} of {total} cleared
            </p>
            <h2 className="bridge-title" id="bridge-title">
              {level.title}
            </h2>
            {win && (
              <p className="bridge-run">
                {firstFail && (
                  <>
                    <span className="is-bad">
                      {fmtStatus(firstFail.status)} · {fmtMs(firstFail.latencyMs)}
                    </span>
                    <ArrowRight size={14} aria-label="then" />
                  </>
                )}
                <span className={win.status === 200 ? 'is-good' : 'is-bad'}>
                  {fmtStatus(win.status)} · {fmtMs(win.latencyMs)}
                </span>
                {win.servedBy && <span className="bridge-by">from {win.servedBy}</span>}
              </p>
            )}
          </div>
        </header>

        {takeaway && (
          <div className="bridge-learn">
            <section>
              <h3 className="bridge-h">You can now explain</h3>
              <p className="bridge-text">{takeaway.canExplain}</p>
            </section>
            <section>
              <h3 className="bridge-h">Where you’ll meet it</h3>
              <p className="bridge-text">{takeaway.meetIt}</p>
            </section>
          </div>
        )}

        <section className="bridge-ticket" aria-live="polite">
          <LiquidTicket cleared={dropped ? after : before} total={total} scale={2} />
          <div>
            <p className="bridge-ticket-label">Bukesh’s ticket</p>
            <p className="bridge-ticket-note">{after >= total ? 'Confirmed. The berth is his.' : leftText}</p>
          </div>
        </section>

        <footer className="bridge-foot">
          {next ? (
            <p className="bridge-next">
              <span className="bridge-h">Up next · Level {next.levelNumber}</span>
              <strong>{next.title}</strong>
              <span className="bridge-next-sub">{next.subtitle}</span>
            </p>
          ) : (
            <p className="bridge-next">
              <span className="bridge-h">Every level cleared</span>
              <strong>You took Bukesh from one server to a sharded database.</strong>
            </p>
          )}
          <div className="bridge-actions">
            <button className="btn" onClick={onStay}>
              Stay on this level
            </button>
            <button className="btn btn-primary" onClick={go} autoFocus>
              {next ? 'Next level' : 'See your ticket'} <ArrowRight size={16} />
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
