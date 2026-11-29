import { useEffect, useRef, useState } from 'react';

/** A number that counts up from 0 whenever `value` changes (section 8.1). */
export function CountUp({
  value,
  ms = 700,
  format,
}: {
  value: number;
  ms?: number;
  format: (n: number) => string;
}) {
  const [shown, setShown] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      setShown(value * (1 - (1 - k) ** 3));
      if (k < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [value, ms]);
  return <>{format(shown)}</>;
}
