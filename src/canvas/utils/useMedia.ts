import { useEffect, useState } from 'react';

export const useMedia = (query: string): boolean => {
  const [on, setOn] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const update = () => setOn(m.matches);
    update();
    m.addEventListener('change', update);
    return () => m.removeEventListener('change', update);
  }, [query]);
  return on;
};

// A phone, either way up. workbench.css never repeats these: it reads the classes set from them.
export const PHONE = '(max-width: 760px), (max-height: 480px) and (pointer: coarse)';
export const PORTRAIT = '(orientation: portrait)';
export const TOUCH = '(pointer: coarse)';
