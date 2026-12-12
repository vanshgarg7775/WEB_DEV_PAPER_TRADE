import { useEffect, useState } from "react";
import useInView from "../hooks/useInView";

// Counts from 0 up to `to` once it scrolls into view. Example: <CountUp to={10000} /> -> 10,000
export default function CountUp({ to, decimals = 0, suffix = "", duration = 1600, className = "", testId }) {
  const [ref, seen] = useInView(0.5);
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!seen) return undefined;
    const start = performance.now();
    let frame;
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      setValue(to * (1 - Math.pow(1 - progress, 3))); // ease-out
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [seen, to, duration]);

  const text = value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return <b ref={ref} className={className} data-testid={testId}>{text}{suffix}</b>;
}
