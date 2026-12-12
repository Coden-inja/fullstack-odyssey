import React from 'react';
import { X, FileCode2 } from 'lucide-react';
import { CanvasNode } from '../types';
import { GeneratedSource, NODE_BLURB } from '../utils/codegen';

interface NodeInspectorProps {
  node: CanvasNode | null;
  source: GeneratedSource | null;
  onClose: () => void;
}

// Read-only: what this node is, and the code it runs given its current wires.
// (No hooks here: the old version called useState after an early return, which
// crashes React the moment the drawer closes.)
export const NodeInspector: React.FC<NodeInspectorProps> = ({ node, source, onClose }) => {
  if (!node || !source) return null;

  return (
    <aside className="inspector" onMouseDown={(e) => e.stopPropagation()}>
      <header className="inspector-head">
        <div>
          <p className="inspector-meta">{node.type === 'browser' ? 'Client' : node.type[0].toUpperCase() + node.type.slice(1)}</p>
          <h3 className="inspector-title">{node.title}</h3>
        </div>
        <button className="icon-btn" onClick={onClose} title="Close">
          <X size={18} />
        </button>
      </header>
      <p className="inspector-blurb">{NODE_BLURB[node.type]}</p>
      <div className="inspector-file">
        <FileCode2 size={16} /> {source.filename}
        <span className="inspector-live">Live</span>
      </div>
      <pre className="inspector-code">
        <code>{source.code}</code>
      </pre>
    </aside>
  );
};
