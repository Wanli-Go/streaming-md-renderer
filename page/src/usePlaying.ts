import { useEffect, useRef, useState } from 'react';

/** Goes on, step by step, until `step` says that there is no more. */
export function usePlaying(step: () => boolean, every: number) {
  const [isPlaying, setPlaying] = useState(false);
  const latest = useRef(step);
  latest.current = step;
  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = setInterval(() => {
      if (!latest.current()) setPlaying(false);
    }, every);
    return () => clearInterval(timer);
  }, [isPlaying, every]);
  return { isPlaying, setPlaying };
}
