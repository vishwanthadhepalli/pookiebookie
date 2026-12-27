import { useState } from "react";
import Friend, { NAMES } from "./Friend.jsx";
import Icon from "./Icon.jsx";
import Replay from "./Replay.jsx";

// An <img> never runs scripts or loads anything, so a model-written SVG is safe here.
function Diagram({ svg, className = "diagram", alt = "Diagram of the idea" }) {
  const [broken, setBroken] = useState(false);
  if (!svg || broken) return null;
  return <img className={className} alt={alt} onError={() => setBroken(true)}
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
          {voice.active < 0 ? <><Icon name="play" /> Read the comic to me</> : <><Icon name="pause" /> Stop</>}
        </button>
        {voice.played && <Replay onClick={() => playAll()} />}
      </>
    );
  }

  const playing = voice.active >= 0;
  if (playing && voice.active !== shown) setShown(voice.active);
  const now = panels[shown];
  // A line whose scene didn't pass keeps the last one that did on screen (or the first, at the start).
  const before = panels.slice(0, shown + 1).findLastIndex((p) => p.scene);
  const at = before < 0 ? panels.findIndex((p) => p.scene) : before;
  const scene = panels[at]?.scene;
  return (
    <div className="video">
      <div className="stage">
        {/* A new image for each line, so its movement starts with the voice. */}
        {scene ? <Diagram key={at} svg={scene} className="scene" alt={panels[at].line} />
          : <div className="backdrop" aria-hidden="true"><Icon name="idea" /></div>}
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
        {playing ? <><Icon name="pause" /> Pause</> : <><Icon name="play" /> Play video</>}
      </button>
      {voice.played && <Replay onClick={() => { setShown(0); playAll(); }} />}
    </div>
  );
}
