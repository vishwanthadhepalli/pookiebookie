import { useEffect, useRef } from "react";

// Our two original characters: Pip is a little book, Ola is a round owl. Drawn and moved by code.
export const NAMES = ["Pip", "Ola"];
const INK = "#1f2544";
const MOUTHS = {
  happy: "M39 61 Q50 71 61 61", curious: "M44 64 Q50 60 56 64", surprised: "M50 59 a5 6 0 1 0 0.1 0",
  thinking: "M43 65 L58 62", listening: "M42 62 Q50 68 58 62", cheer: "M37 59 Q50 80 63 59 Z",
  oops: "M41 66 Q45 61 50 65 T59 64",
};
const BROWS = {
  happy: "M32 32 Q38 29 44 32 M56 32 Q62 29 68 32", curious: "M32 33 Q38 30 44 33 M56 28 Q62 24 68 28",
  surprised: "M32 27 Q38 23 44 27 M56 27 Q62 23 68 27", thinking: "M32 30 L44 33 M56 29 Q62 25 68 28",
  listening: "M32 29 Q38 26 44 29 M56 29 Q62 26 68 29", cheer: "M32 28 Q38 24 44 28 M56 28 Q62 24 68 28",
  oops: "M32 33 L44 28 M56 28 L68 33",
};

function Eyes({ mood }) {
  if (mood === "cheer") return <path d="M33 45 Q39 37 45 45 M55 45 Q61 37 67 45" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />;
  const [dx, dy] = mood === "thinking" ? [2, -3] : [0, 0]; // looking up while working it out
  return (
    <g className="eyes">
      {[39, 61].map((x) => (
        <g key={x}>
          <circle cx={x} cy="43" r="9" fill="#fff" />
          <circle cx={x + dx} cy={43 + dy} r={mood === "surprised" ? 6.5 : 5} fill={INK} />
          <circle cx={x + dx + 2} cy={41 + dy} r="1.8" fill="#fff" />
        </g>
      ))}
    </g>
  );
}

// `level` says how loud the voice is right now (0 to 1), so the mouth can follow it.
export default function Friend({ who, mood = "happy", talking, level }) {
  const open = useRef(null);
  useEffect(() => {
    if (!talking || !level) return;
    let frame;
    const move = () => {
      open.current?.setAttribute("ry", String(2 + level() * 10));
      frame = requestAnimationFrame(move);
    };
    move();
    return () => cancelAnimationFrame(frame);
  }, [talking, level]);

  return (
    <svg className={`friend ${mood}` + (talking ? " talking" : "") + (level ? "" : " free")} viewBox="0 0 100 100" role="img" aria-label={`${NAMES[who]}, ${mood}`}>
      <g className="body">
        {who === 0 ? (
          <>
            <path className="arm left" d="M20 58 Q8 64 8 76" stroke="#b8264c" strokeWidth="7" fill="none" strokeLinecap="round" />
            <path className="arm right" d="M80 58 Q92 64 92 76" stroke="#b8264c" strokeWidth="7" fill="none" strokeLinecap="round" />
            <rect x="18" y="12" width="64" height="80" rx="11" fill="#ff5c83" />
            <rect x="24" y="17" width="54" height="68" rx="7" fill="#fff4e0" />
            <rect x="18" y="12" width="10" height="80" rx="5" fill="#d93a63" />
            <path d="M62 12 h10 v18 l-5 -5 l-5 5 Z" fill="#ffb800" />
          </>
        ) : (
          <>
            <path className="arm left" d="M19 52 Q5 62 10 78" stroke="#06a47c" strokeWidth="10" fill="none" strokeLinecap="round" />
            <path className="arm right" d="M81 52 Q95 62 90 78" stroke="#06a47c" strokeWidth="10" fill="none" strokeLinecap="round" />
            <path d="M20 32 L25 6 L43 20 H57 L75 6 L80 32 Z" fill="#06a47c" />
            <ellipse cx="50" cy="53" rx="34" ry="40" fill="#14d9a0" />
            <ellipse cx="50" cy="66" rx="23" ry="23" fill="#e6fff7" />
            <path d="M46 50 L54 50 L50 56 Z" fill="#ffb800" />
          </>
        )}
        <path d={BROWS[mood]} fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <Eyes mood={mood} />
        {(mood === "cheer" || mood === "happy") && (
          <g fill="#ff8fab" opacity="0.55"><circle cx="30" cy="56" r="5" /><circle cx="70" cy="56" r="5" /></g>
        )}
        {talking
          ? <ellipse ref={open} className="mouth" cx="50" cy="65" rx="8" ry="4" fill={INK} />
          : <path d={MOUTHS[mood]} fill={mood === "cheer" ? INK : "none"} stroke={INK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
      </g>
    </svg>
  );
}
