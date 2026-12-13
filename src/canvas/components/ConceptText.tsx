import React, { useMemo } from 'react';
import { Concept, conceptsUpTo } from '../data/concepts';

interface ConceptTextProps {
  text: string;
  level: number;
  newIds?: string[];
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const conceptMatcher = (level: number) => {
  const lookup = new Map<string, Concept>();
  conceptsUpTo(level).forEach((c) => [c.term, ...c.aliases].forEach((t) => lookup.set(t.toLowerCase(), c)));
  const alts = [...lookup.keys()].sort((a, b) => b.length - a.length).map(escape);
  const re = alts.length ? new RegExp(`(?<![\\w-])(${alts.join('|')})(?![\\w-])`, 'gi') : null;
  return { lookup, re };
};

// Underlines the first mention of each concept the reader has met, with its
// definition on hover. Terms introduced by this level are marked as new.
// `seen` is shared across calls so "first mention" holds across a whole story.
const linkConcepts = (
  text: string,
  m: ReturnType<typeof conceptMatcher>,
  newIds: string[],
  seen: Set<string>,
  key: string
): React.ReactNode[] => {
  if (!m.re) return [text];
  const out: React.ReactNode[] = [];
  const re = new RegExp(m.re.source, m.re.flags);
  let last = 0;
  let hit: RegExpExecArray | null;
  while ((hit = re.exec(text))) {
    const c = m.lookup.get(hit[0].toLowerCase());
    if (!c || seen.has(c.id)) continue;
    seen.add(c.id);
    out.push(text.slice(last, hit.index));
    out.push(
      <span key={`${key}-${hit.index}`} className={`concept-term ${newIds.includes(c.id) ? 'is-new' : ''}`} title={`${c.term}: ${c.definition}`}>
        {hit[0]}
      </span>
    );
    last = hit.index + hit[0].length;
  }
  out.push(text.slice(last));
  return out;
};

export const ConceptText: React.FC<ConceptTextProps> = ({ text, level, newIds = [] }) => {
  const parts = useMemo(() => linkConcepts(text, conceptMatcher(level), newIds, new Set(), 'c'), [text, level, newIds]);
  return <>{parts}</>;
};

interface StoryTextProps extends ConceptTextProps {
  // nodes on the canvas: a mention of one in the story highlights it there
  nodes: { id: string; title: string }[];
  onHoverNode: (id: string | null) => void;
}

// The level story: one paragraph per beat (split on blank lines), `code` for
// domain notation, concept underlines, and node names linked to the canvas.
export const StoryText: React.FC<StoryTextProps> = ({ text, level, newIds = [], nodes, onHoverNode }) => {
  const nodeKey = nodes.map((n) => `${n.id}:${n.title}`).join('|');
  const paragraphs = useMemo(() => {
    const m = conceptMatcher(level);
    const seen = new Set<string>();
    const byTitle = new Map(nodes.map((n) => [n.title.toLowerCase(), n.id]));
    const titles = [...byTitle.keys()].sort((a, b) => b.length - a.length).map(escape);
    const nodeRe = titles.length ? new RegExp(`(?<![\\w-])(${titles.join('|')})(?![\\w-])`, 'gi') : null;

    const prose = (t: string, key: string): React.ReactNode[] => {
      if (!nodeRe) return linkConcepts(t, m, newIds, seen, key);
      const out: React.ReactNode[] = [];
      const re = new RegExp(nodeRe.source, nodeRe.flags);
      let last = 0;
      let hit: RegExpExecArray | null;
      while ((hit = re.exec(t))) {
        const id = byTitle.get(hit[0].toLowerCase())!;
        out.push(...linkConcepts(t.slice(last, hit.index), m, newIds, seen, `${key}-${last}`));
        out.push(
          <span key={`${key}-n${hit.index}`} className="node-ref" onMouseEnter={() => onHoverNode(id)} onMouseLeave={() => onHoverNode(null)}>
            {linkConcepts(hit[0], m, newIds, seen, `${key}-nc${hit.index}`)}
          </span>
        );
        last = hit.index + hit[0].length;
      }
      out.push(...linkConcepts(t.slice(last), m, newIds, seen, `${key}-${last}`));
      return out;
    };

    return text.split(/\n{2,}/).map((para, p) =>
      para.split('`').map((seg, i) =>
        i % 2 ? (
          <code key={`${p}-${i}`} className="story-code">
            {seg}
          </code>
        ) : (
          <React.Fragment key={`${p}-${i}`}>{prose(seg, `${p}-${i}`)}</React.Fragment>
        )
      )
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, level, newIds, nodeKey, onHoverNode]);

  return (
    <>
      {paragraphs.map((parts, i) => (
        <p key={i}>{parts}</p>
      ))}
    </>
  );
};
