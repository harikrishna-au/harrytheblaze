import { useEffect, useRef, useState } from "react";

/** A number that runs to its new value. Screen readers, and people who want less motion, get the value itself. */
export function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(0);
  useEffect(() => {
    const start = from.current;
    from.current = value;
    if (start === value || !window.matchMedia("(prefers-reduced-motion: no-preference)").matches)
      return setShown(value);
    let frame = 0;
    const began = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - began) / 520));
      setShown(Math.round(start + (value - start) * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    setShown(start);
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return (
    <>
      <span className="sr">{value}</span>
      <span aria-hidden="true">{shown}</span>
    </>
  );
}
