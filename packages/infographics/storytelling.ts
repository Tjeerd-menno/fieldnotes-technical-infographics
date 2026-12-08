import { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';

/** Zero-based stage at a given scroll position, including the final endpoint. */
export function stageAtProgress(progress: number, stepCount: number) {
  const bounded = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  return Math.max(0, Math.min(stepCount - 1, Math.floor(bounded * stepCount)));
}

/** Complete on mount, with optional finite playback and manual navigation. */
export function usePlayback(stepCount: number, interval = 1600) {
  const reduced = Boolean(useReducedMotion());
  const last = Math.max(0, stepCount - 1);
  const [selected, setSelected] = useState(last);
  const [playing, setPlaying] = useState(false);
  const stage = Math.min(selected, last);

  useEffect(() => {
    if (!playing) return;
    if (reduced) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      if (stage === last) setPlaying(false);
      else setSelected(stage + 1);
    }, interval);
    return () => clearTimeout(timer);
  }, [playing, stage, last, interval, reduced]);

  function select(step: number) {
    setPlaying(false);
    setSelected(Number.isFinite(step) ? Math.min(last, Math.max(0, Math.floor(step))) : 0);
  }

  return {
    stage, playing, reduced, select,
    showAll: () => select(last),
    pause: () => setPlaying(false),
    play: () => {
      if (reduced || stepCount < 2) return;
      setSelected(0);
      setPlaying(true);
    }
  };
}
