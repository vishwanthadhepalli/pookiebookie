import { useEffect, useRef } from "react";

// Our two original characters, two friends studying together. Drawn and moved by code.
// Speaker 0 is Arjun, who asks; speaker 1 is Anu, who explains.
export const NAMES = ["Arjun", "Anu"];
const LOOKS = [
  { skin: "#c68a62", shade: "#b0764f", hair: "#231b2e", top: "#1fb871", sleeve: "#178f57" },
  { skin: "#d29a73", shade: "#bb825c", hair: "#2b1b25", top: "#c2452d", sleeve: "#9c3521" },
];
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
  const look = LOOKS[who];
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
    <svg className={`friend ${mood}` + (talking ? " talking" : "") + (level ? "" : " free")} viewBox="0 0 100 108" role="img" aria-label={`${NAMES[who]}, ${mood}`}>
      <g className="body">
        {who === 1 && <path d="M50 4 C18 4 14 32 16 56 C17 74 10 82 12 88 C24 92 34 86 34 80 L66 80 C66 86 76 92 88 88 C90 82 83 74 84 56 C86 32 82 4 50 4 Z" fill={look.hair} />}
        <path className="arm left" d="M24 90 Q13 93 10 103" stroke={look.sleeve} strokeWidth="9" fill="none" strokeLinecap="round" />
        <path className="arm right" d="M76 90 Q87 93 90 103" stroke={look.sleeve} strokeWidth="9" fill="none" strokeLinecap="round" />
        <path d="M18 108 C18 90 30 82 50 82 C70 82 82 90 82 108 Z" fill={look.top} />
        <path d="M42 70 h16 v14 q-8 8 -16 0 Z" fill={look.shade} />
        <circle cx="20" cy="47" r="6" fill={look.skin} />
        <circle cx="80" cy="47" r="6" fill={look.skin} />
        <path d="M50 10 C29 10 20 25 20 45 C20 66 35 80 50 80 C65 80 80 66 80 45 C80 25 71 10 50 10 Z" fill={look.skin} />
        {who === 0 ? (
          <path d="M19 44 C12 16 30 3 50 5 C62 0 82 10 82 26 C85 32 83 39 81 45 C78 34 74 27 68 23 C54 31 34 30 26 26 C22 31 20 37 19 44 Z" fill={look.hair} />
        ) : (
          <>
            <path d="M20 45 C16 18 32 8 50 8 C70 8 84 20 80 46 C76 32 68 24 60 18 C52 28 36 30 26 28 C22 33 21 39 20 45 Z" fill={look.hair} />
            <g fill="#ffb800"><circle cx="20" cy="56" r="3.5" /><circle cx="80" cy="56" r="3.5" /></g>
            <circle cx="50" cy="27" r="2" fill="#c2452d" />
          </>
        )}
        <path d="M50 49 Q47 55 52 56" fill="none" stroke={look.shade} strokeWidth="2.5" strokeLinecap="round" />
        <path d={BROWS[mood]} fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <Eyes mood={mood} />
        {(mood === "cheer" || mood === "happy") && (
          <g fill="#ff6f8f" opacity="0.35"><circle cx="30" cy="56" r="5" /><circle cx="70" cy="56" r="5" /></g>
        )}
        {talking
          ? <ellipse ref={open} className="mouth" cx="50" cy="65" rx="8" ry="4" fill={INK} />
          : <path d={MOUTHS[mood]} fill={mood === "cheer" ? INK : "none"} stroke={INK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
      </g>
    </svg>
  );
}
