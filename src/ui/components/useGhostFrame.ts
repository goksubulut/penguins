import { useEffect, useState } from 'react';
import type { GhostTimeline } from '../../state/ghostTimeline';

/** Index of the ghost-replay frame that is currently visible (-1 before the first). */
export function useGhostFrame(timeline: GhostTimeline | null, key: number | null): number {
  const [frame, setFrame] = useState<{ key: number | null; i: number }>({ key: null, i: -1 });
  useEffect(() => {
    if (!timeline) return;
    const ts = timeline.frames.map((f, i) => setTimeout(() => setFrame({ key, i }), f.at));
    return () => ts.forEach(clearTimeout);
  }, [timeline, key]);
  return frame.key === key ? frame.i : -1;
}
