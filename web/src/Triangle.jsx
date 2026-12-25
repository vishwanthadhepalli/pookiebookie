// A right triangle drawn to scale from numbers our server worked out.
export default function Triangle({ t }) {
  const k = Math.min(240 / t.base, 150 / t.height); // pixels per metre, so angles stay true
  const w = t.base * k, h = t.height * k;
  const left = (320 - w) / 2, floor = 190, right = left + w, top = floor - h;
  // Looking up: the eye is bottom left. Looking down: the eye is top right.
  const corner = [right, floor], eye = t.depression ? [right, top] : [left, floor];
  const far = t.depression ? [left, floor] : [right, top];
  const a = (t.angle * Math.PI) / 180, r = 34;
  const arc = t.depression
    ? `M ${eye[0] - r} ${eye[1]} A ${r} ${r} 0 0 0 ${eye[0] - r * Math.cos(a)} ${eye[1] + r * Math.sin(a)}`
    : `M ${eye[0] + r} ${eye[1]} A ${r} ${r} 0 0 0 ${eye[0] + r * Math.cos(a)} ${eye[1] - r * Math.sin(a)}`;
  const label = (side) => (t.concept ? "" : side === t.known || side === t.find ? `${t[side]} m` : "");
  const tone = (side) => (side === t.find ? "#c2410c" : "#1f2544");
  // The answer shows "?" first, then fades in once there has been time to think.
  const phase = (side) => (side === t.find && !t.concept ? "answer" : undefined);
  const spot = { base: [left + w / 2, floor + 22], height: [right + 26, floor - h / 2], slant: [left + w / 2 - 26, floor - h / 2 - 10] };

  return (
    <svg className="triangle" viewBox="0 0 320 220" role="img"
         aria-label={`Right triangle with angle ${t.angle} degrees`}>
      <path className="draw" pathLength="1" d={`M ${left} ${floor} H ${right} V ${top}`} fill="none" stroke="#2f7fe0" strokeWidth="4" />
      {t.depression && <line x1={left} y1={top} x2={right} y2={top} stroke="#6c74b8" strokeWidth="2" strokeDasharray="6 6" />}
      <line className="draw late" pathLength="1" x1={eye[0]} y1={eye[1]} x2={far[0]} y2={far[1]} stroke="#ef476f" strokeWidth="4" />
      <path d={arc} fill="none" stroke="#06d6a0" strokeWidth="3" />
      <rect x={corner[0] - 12} y={corner[1] - 12} width="12" height="12" fill="none" stroke="#2f7fe0" />
      <circle cx={eye[0]} cy={eye[1]} r="7" fill="#06d6a0" />
      <text x={eye[0] + (t.depression ? -52 : 54)} y={eye[1] + (t.depression ? 24 : -10)} fill="#0b8f66">{t.concept ? "θ" : `${t.angle}°`}</text>
      {Object.entries(spot).map(([side, [x, y]]) => (
        <text key={side} className={phase(side)} x={x} y={y} fill={tone(side)}>{label(side)}</text>
      ))}
      {!t.concept && <text className="unknown" x={spot[t.find][0]} y={spot[t.find][1]} fill="#c2410c">?</text>}
    </svg>
  );
}
