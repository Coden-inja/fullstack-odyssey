import React from 'react';
import peek from '../assets/mascot/peek.png';
import explain from '../assets/mascot/explain.png';
import confused from '../assets/mascot/confused.png';
import congrats from '../assets/mascot/congrats.png';
import hint from '../assets/mascot/hint.png';

// The site's mascot: a top-down sandwich (the stack, in layers) with a bite out of one corner.
// Five still poses, no animation. Images are 240px tall; shown at `size` px tall.
export type MascotPose = 'peek' | 'explain' | 'confused' | 'congrats' | 'hint';
const SRC: Record<MascotPose, string> = { peek, explain, confused, congrats, hint };

export const Mascot: React.FC<{ pose: MascotPose; size?: number; className?: string }> = ({ pose, size = 64, className }) => (
  <img className={`mascot ${className ?? ''}`} src={SRC[pose]} height={size} alt="" draggable={false} />
);
