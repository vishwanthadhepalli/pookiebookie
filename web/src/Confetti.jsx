const COLORS = ["#ffd166", "#06d6a0", "#ef476f", "#2f9bff", "#6c47ff"];

export default function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 60 }, (_, i) => (
        <i key={i} style={{ left: `${(i * 37) % 100}%`, background: COLORS[i % COLORS.length],
                            animationDelay: `${(i % 12) * 0.08}s`, animationDuration: `${1.8 + (i % 5) * 0.3}s` }} />
      ))}
    </div>
  );
}
