import { useState } from "react";

const NAMES = ["Pip", "Ola"];
const MOUTHS = { happy: "M38 58 Q50 70 62 58", curious: "M44 62 Q50 58 56 62", surprised: "M50 56 a6 7 0 1 0 0.1 0", thinking: "M42 62 L58 60" };

// Our two original characters: Pip is a little book, Ola is a round owl.
function Friend({ who, mood, talking }) {
  return (
    <svg className={"friend" + (talking ? " talking" : "")} viewBox="0 0 100 100" role="img" aria-label={`${NAMES[who]}, ${mood}`}>
      {who === 0 ? (
        <>
          <rect x="18" y="12" width="64" height="78" rx="8" fill="#ef476f" />
          <rect x="24" y="16" width="54" height="68" rx="5" fill="#fff4e0" />
          <rect x="18" y="12" width="9" height="78" rx="4" fill="#b8264c" />
        </>
      ) : (
        <>
          <path d="M20 30 L28 8 L42 22 H58 L72 8 L80 30 Z" fill="#06a47c" />
          <ellipse cx="50" cy="52" rx="34" ry="40" fill="#06d6a0" />
          <ellipse cx="50" cy="62" rx="22" ry="24" fill="#e6fff7" />
        </>
      )}
      <circle cx="39" cy="42" r={mood === "surprised" ? 7 : 5} fill="#10142b" />
      <circle cx="61" cy="42" r={mood === "surprised" ? 7 : 5} fill="#10142b" />
      <path className="mouth" d={MOUTHS[mood]} fill="none" stroke="#10142b" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

// An <img> never runs scripts or loads anything, so a model-written SVG is safe here.
function Diagram({ svg }) {
  const [broken, setBroken] = useState(false);
  if (!svg || broken) return null;
  return <img className="diagram" alt="Diagram of the idea" onError={() => setBroken(true)}
              src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} />;
}

export default function Story({ kind, story, voice }) {
  const [shown, setShown] = useState(0); // the video stays on the last panel it played
  const { panels, svg } = story;
  const line = (p) => ({ text: p.line, voice: p.speaker });
  const pictured = Math.max(0, panels.findIndex((p) => p.diagram)); // the comic shows it once
  const playAll = (from = 0) => voice.play(panels.slice(from).map(line), from);

  if (kind === "comic") {
    return (
      <>
        <div className="comic">
          {panels.map((p, i) => (
            <button key={i} className={`panel side${p.speaker}` + (voice.active === i ? " on" : "")}
                    style={{ "--i": i }} onClick={() => voice.play([line(p)], i)}>
              {i === pictured && <Diagram svg={svg} />}
              <span className="who">
                <Friend who={p.speaker} mood={p.mood} talking={voice.active === i} />
                <span className="bubble"><b>{NAMES[p.speaker]}</b>{p.line}</span>
              </span>
            </button>
          ))}
        </div>
        <button className="primary" onClick={() => (voice.active < 0 ? playAll() : voice.stop())}>
          {voice.active < 0 ? "▶ Read the comic to me" : "⏸ Stop"}
        </button>
      </>
    );
  }

  const playing = voice.active >= 0;
  if (playing && voice.active !== shown) setShown(voice.active);
  const now = panels[shown];
  return (
    <div className="video">
      <div className="stage">
        {now.diagram ? <Diagram svg={svg} /> : <div className="backdrop" aria-hidden="true">✨</div>}
        <div className="cast">
          {[0, 1].map((who) => (
            <Friend key={who} who={who} mood={who === now.speaker ? now.mood : "happy"} talking={playing && who === now.speaker} />
          ))}
        </div>
      </div>
      <p className="subtitle" aria-live="polite"><b>{NAMES[now.speaker]}:</b> {now.line}</p>
      <div className="timeline">
        {panels.map((_, i) => (
          <button key={i} className={i <= shown ? "seen" : ""} aria-label={`Scene ${i + 1}`}
                  onClick={() => { setShown(i); playAll(i); }} />
        ))}
      </div>
      <button className="primary" onClick={() => (playing ? voice.stop() : playAll(shown === panels.length - 1 ? 0 : shown))}>
        {playing ? "⏸ Pause" : "▶ Play video"}
      </button>
    </div>
  );
}
