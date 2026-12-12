import React, { useMemo } from 'react';
import { ArrowRight, Check, CheckCircle2 } from 'lucide-react';
import { LevelDefinition } from '../types';
import { conceptById } from '../data/concepts';

interface LevelCompleteProps {
  level: LevelDefinition;
  isLast: boolean;
  onNext: () => void;
  onStay: () => void;
}

// The recap: what you just built, the words you now own, and a true story from
// computing history instead of a generic "great job".
export const LevelComplete: React.FC<LevelCompleteProps> = ({ level, isLast, onNext, onStay }) => {
  const fact = useMemo(() => level.facts[Math.floor(Math.random() * level.facts.length)], [level]);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.stopPropagation()}>
      <div className="modal" role="dialog" aria-label={`Level ${level.levelNumber} cleared`}>
        <p className="modal-meta">
          <CheckCircle2 size={16} /> Level {level.levelNumber} cleared
        </p>
        <h2 className="modal-title">{level.title}</h2>

        <ul className="modal-goals">
          {level.goals.map((g, i) => (
            <li key={i}>
              <Check size={16} /> {g.label}
            </li>
          ))}
        </ul>

        <section className="modal-section">
          <h3 className="modal-h">New words</h3>
          <p className="modal-text">
            {level.introduces.map((id, i) => (
              <React.Fragment key={id}>
                {i > 0 && ', '}
                <span className="concept-term" title={conceptById(id)?.definition}>
                  {conceptById(id)?.term}
                </span>
              </React.Fragment>
            ))}
          </p>
        </section>

        <section className="modal-section">
          <h3 className="modal-h">History</h3>
          <p className="modal-text">{fact}</p>
        </section>

        <div className="modal-actions">
          <button className="btn" onClick={onStay}>
            Stay
          </button>
          {!isLast ? (
            <button className="btn btn-primary" onClick={onNext} autoFocus>
              Next level <ArrowRight size={16} />
            </button>
          ) : (
            <button className="btn btn-primary" onClick={onStay} autoFocus>
              Finish
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
