import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { api, fetchFile, post } from "./api.js";
import { crop, drawPages } from "./BookPart.jsx";
import Triangle from "./Triangle.jsx";
import useVoice from "./useVoice.js";
import Waiting from "./Waiting.jsx";

const TAGS = { hook: "🤔 Wonder", idea: "💡 Key idea", example: "🧮 Example", mistake: "⚠️ Watch out", recap: "✅ Recap" };

// Cuts the book's own figures out of the uploaded pages.
async function figures(url, scenes) {
  const spots = scenes.map((s) => s.figure).filter(Boolean);
  if (!spots.length) return {};
  const numbers = [...new Set(spots.map((f) => f.page))];
  const pages = await drawPages(await fetchFile(url), numbers);
  return Object.fromEntries(scenes.flatMap((s, i) => {
    const page = s.figure && pages.find((p) => p.number === s.figure.page);
    return page ? [[i, crop(page.element, s.figure.box)]] : [];
  }));
}

export default function Reel({ learningId, chapterId, onClose }) {
  const chapter = `/api/learnings/${learningId}/chapters/${chapterId}`;
  const [language, setLanguage] = useState(localStorage.getItem("lang") || "ta-IN");
  const [languages, setLanguages] = useState({});
  const [reel, setReel] = useState(null);
  const [pictures, setPictures] = useState({});
  const [shown, setShown] = useState(0);
  const [error, setError] = useState("");
  const voice = useVoice(language, setError);
  const touch = useRef(null);
  const playing = voice.active >= 0;
  if (playing && voice.active !== shown) setShown(voice.active);

  useEffect(() => { fetch("/api/languages").then((r) => r.json()).then(setLanguages).catch(() => {}); }, []);

  useEffect(() => {
    let current = true;
    voice.stop();
    setReel(null);
    setPictures({});
    setShown(0);
    setError("");
    post(`${chapter}/reel?language=${language}`, {})
      .then((made) => {
        if (!current) return;
        setReel(made);
        figures(`${chapter}/file`, made.scenes).then((p) => current && setPictures(p)).catch(() => {});
      })
      .catch((e) => current && setError(e.message));
    return () => { current = false; };
  }, [language]);

  const scenes = reel?.scenes || [];
  const play = (from) => voice.play(scenes.slice(from).map((s, i) => ({
    text: s.line,
    load: async () => (await api(`${chapter}/reel/audio/${from + i}?language=${language}`)).audio,
  })), from);

  function go(to) {
    const next = Math.max(0, Math.min(scenes.length - 1, to));
    setShown(next);
    if (playing) play(next);
  }

  const scene = scenes[shown];
  return createPortal(
    <div className="reel" role="dialog" aria-label="ReelLearn"
         onTouchStart={(e) => { touch.current = e.touches[0].clientY; }}
         onTouchEnd={(e) => {
           const moved = e.changedTouches[0].clientY - touch.current;
           if (Math.abs(moved) > 60) go(shown + (moved < 0 ? 1 : -1));
         }}>
      <div className="segments">{scenes.map((_, i) => <i key={i} className={i <= shown ? "seen" : ""} />)}</div>
      <div className="top">
        <strong>🎞 {reel?.title || "ReelLearn"}</strong>
        <select aria-label="Language" value={language}
                onChange={(e) => { localStorage.setItem("lang", e.target.value); setLanguage(e.target.value); }}>
          {Object.entries(languages).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </select>
        <button onClick={onClose} aria-label="Close reel">✕</button>
      </div>
      {error && <p className="status" role="alert">{error}</p>}
      {!reel && !error && <Waiting message="Making your reel from the whole chapter…" />}
      {scene && (
        <>
          <div className={"slide " + scene.kind} key={shown} onClick={() => (playing ? voice.stop() : play(shown))}>
            <span className="kind">{TAGS[scene.kind]}</span>
            <h2>{scene.heading}</h2>
            {pictures[shown] ? <img src={pictures[shown]} alt="Figure from your book" />
              : scene.triangle ? <Triangle t={scene.triangle} />
              : <div className="big" aria-hidden="true">{TAGS[scene.kind].split(" ")[0]}</div>}
            <p aria-live="polite">{scene.line}</p>
          </div>
          <div className="controls">
            <button onClick={() => go(shown - 1)} disabled={shown === 0} aria-label="Previous scene">↑</button>
            <button className="primary" onClick={() => (playing ? voice.stop() : play(shown === scenes.length - 1 ? 0 : shown))}>
              {playing ? "⏸ Pause" : "▶ Play reel"}
            </button>
            <button onClick={() => go(shown + 1)} disabled={shown === scenes.length - 1} aria-label="Next scene">↓</button>
          </div>
        </>
      )}
    </div>,
    document.body,
  );
}
