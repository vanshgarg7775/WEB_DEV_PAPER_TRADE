import { useEffect, useRef, useState } from "react";

// Wraps a number and briefly flashes green/red when it goes up/down.
export default function PriceFlash({ value, children, className = "", testId }) {
  const previous = useRef(value);
  const [dir, setDir] = useState("");

  useEffect(() => {
    if (value > previous.current) setDir("up");
    else if (value < previous.current) setDir("down");
    previous.current = value;
    const timer = setTimeout(() => setDir(""), 700);
    return () => clearTimeout(timer);
  }, [value]);

  return (
    <span data-testid={testId} className={`flash ${dir ? "flash-" + dir : ""} ${className}`}>
      {children}
    </span>
  );
}
