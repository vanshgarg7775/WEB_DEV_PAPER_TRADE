import { useEffect, useState } from "react";
import useInView from "../hooks/useInView";

// What gets "typed". kind: cmd = typed letter by letter, ok / wait = result lines that pop in.
const SCRIPT = [
  { kind: "cmd", text: "buy 0.5 ETH --market" },
  { kind: "ok", text: "FILLED   0.5 ETH @ 1,447.17 USDT   fee 0.72" },
  { kind: "cmd", text: "sell 0.5 ETH --limit 1,591.00" },
  { kind: "wait", text: "OPEN     waiting for the market to reach 1,591.00" },
  { kind: "ok", text: "FILLED   0.5 ETH @ 1,591.00 USDT   profit +71.18" },
];
const TYPE_MS = 45;
const LINE_PAUSE_MS = 700;
const RESTART_MS = 3200;

export default function TerminalDemo() {
  const [ref, seen] = useInView(0.4);
  const [lines, setLines] = useState([]);   // finished lines
  const [typing, setTyping] = useState(""); // the command being typed right now

  useEffect(() => {
    if (!seen) return undefined;
    let stopped = false;
    const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(() => !stopped && fn(), ms));

    function playLine(n) {
      if (n >= SCRIPT.length) { later(() => { setLines([]); playLine(0); }, RESTART_MS); return; }
      const line = SCRIPT[n];
      if (line.kind !== "cmd") { setLines((l) => [...l, line]); later(() => playLine(n + 1), LINE_PAUSE_MS); return; }
      for (let c = 1; c <= line.text.length; c++) later(() => setTyping(line.text.slice(0, c)), c * TYPE_MS);
      later(() => { setTyping(""); setLines((l) => [...l, line]); playLine(n + 1); }, line.text.length * TYPE_MS + LINE_PAUSE_MS / 2);
    }
    playLine(0);
    return () => { stopped = true; timers.forEach(clearTimeout); };
  }, [seen]);

  return (
    <div ref={ref} className="terminal" data-testid="terminal-demo">
      <div className="terminal-bar"><i /><i /><i /><span>papertrade — demo</span></div>
      <div className="terminal-body mono">
        {lines.map((l, i) => (
          <p key={i} className={`t-${l.kind}`}>{l.kind === "cmd" ? <><span className="prompt">$</span> {l.text}</> : l.text}</p>
        ))}
        <p className="t-cmd"><span className="prompt">$</span> {typing}<i className="caret" /></p>
      </div>
    </div>
  );
}
