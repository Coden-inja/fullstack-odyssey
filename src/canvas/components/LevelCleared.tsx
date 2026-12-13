import React, { useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import { LevelDefinition } from '../types';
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
  onNext: () => void;
  onStay: () => void;
}

const fmtMs = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms)} ms`);
const fmtStatus = (s: number) => (s === 200 ? '200 OK' : s === 0 ? 'no answer' : String(s));

// Shown once a level is cleared. It only holds what the sidebar does not:
// the before/after of the player's own run and a look at the next level.
export const LevelCleared: React.FC<LevelClearedProps> = ({ level, next, firstFail, win, onNext, onStay }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onStay();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStay]);

  return (
    <div className="cleared-scrim" onMouseDown={(e) => e.target === e.currentTarget && onStay()}>
      <div className="cleared" role="dialog" aria-modal="true" aria-labelledby="cleared-title">
        <div className="cleared-head">
          <Mascot pose="congrats" size={112} />
          <div>
            <p className="cleared-meta">Level {level.levelNumber} cleared</p>
            <h2 className="cleared-title" id="cleared-title">
              {level.title}
            </h2>
          </div>
        </div>

        {win && (
          <section className="cleared-section">
            <h3 className="cleared-h">Your result</h3>
            <dl className="cleared-run">
              {firstFail && (
                <>
                  <dt>First try</dt>
                  <dd className="is-bad">
                    {fmtStatus(firstFail.status)} · {fmtMs(firstFail.latencyMs)}
                  </dd>
                </>
              )}
              <dt>{firstFail ? 'Now' : 'Bukesh got'}</dt>
              <dd className={win.status === 200 ? 'is-good' : 'is-bad'}>
                {fmtStatus(win.status)} · {fmtMs(win.latencyMs)}
                {win.servedBy && <span className="cleared-by"> · from {win.servedBy}</span>}
              </dd>
            </dl>
          </section>
        )}

        {next ? (
          <section className="cleared-section">
            <h3 className="cleared-h">Up next</h3>
            <p className="cleared-next">
              <strong>{next.title}</strong>
              <span>{next.subtitle}</span>
            </p>
          </section>
        ) : (
          <section className="cleared-section">
            <p className="cleared-next">
              <strong>Every level cleared.</strong>
              <span>You took Bukesh from one server to a sharded database.</span>
            </p>
          </section>
        )}

        <div className="cleared-actions">
          <button className="btn" onClick={onStay}>
            Stay here
          </button>
          {next && (
            <button className="btn btn-primary" onClick={onNext} autoFocus>
              Next level <ArrowRight size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
