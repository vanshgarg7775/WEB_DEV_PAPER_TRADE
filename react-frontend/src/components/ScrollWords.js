import useInView from "../hooks/useInView";

// Heading text whose words fade in one by one when the heading scrolls into view.
export default function ScrollWords({ children }) {
  const [ref, seen] = useInView(0.6);
  return (
    <span ref={ref} className={`scroll-words ${seen ? "in" : ""}`}>
      {children.split(" ").map((word, i) => (
        <span key={i} className="sw" style={{ transitionDelay: `${i * 0.12}s` }}>{word}&nbsp;</span>
      ))}
    </span>
  );
}
