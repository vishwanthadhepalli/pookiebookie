import { useEffect, useRef, useState } from "react";
import { post, saveLanguage } from "./api.js";
import Ask from "./Ask.jsx";
import Story from "./Story.jsx";
import useVoice from "./useVoice.js";
import Waiting from "./Waiting.jsx";
import Icon from "./Icon.jsx";
import Replay from "./Replay.jsx";

const CHOICES = [["cards", "Cards", "Quick picture notes"], ["comic", "Comic", "Two friends explain it"], ["video", "Video", "Watch and listen"]];

// What to make from a highlighted part: cards, a comic or a video.
// `choice`, when given, is picked by the toolbar beside the book and the buttons here are left out.
export default function ReadAlong({ learningId, chapterId, blocks, images, onClose, choice: given }) {
  const where = { learning: learningId, chapter: chapterId };
  const [languages, setLanguages] = useState({});
  const [language, setLanguage] = useState(localStorage.getItem("lang") || "ta-IN");
  const [own, setChoice] = useState(null);
  const choice = given === undefined ? own : given;
  const [made, setMade] = useState({}); // results by style and language, so switching costs nothing
  const [error, setError] = useState("");
  const voice = useVoice(language, setError);
  const style = choice && (choice === "comic" ? "story" : choice);
  const result = made[style + language];
  const asked = useRef(new Set());

  useEffect(() => { fetch("/api/languages").then((r) => r.json()).then(setLanguages).catch(() => {}); }, []);

  useEffect(() => {
    voice.stop();
    setError("");
    const key = style + language;
    if (!style || made[key] || asked.current.has(key)) return;
    asked.current.add(key);
    post("/api/visualise", { ...where, blocks, language, style })
      .then((data) => setMade((all) => ({ ...all, [key]: data })))
      .catch((e) => { asked.current.delete(key); setError(e.message); setChoice(null); });
  }, [choice, language]);

  const cards = style === "cards" && result?.cards;
  const playCards = () => voice.play(cards.map((c) => ({ text: `${c.heading}. ${c.line}`, voice: 1 })));

  return (
    <div className="along" role="dialog" aria-label="Explanation">
      <div className="top">
        <strong>{result?.title || (choice ? "Making it…" : "How do you want to learn this?")}</strong>
        <select aria-label="Language" value={language}
                onChange={(e) => { saveLanguage(e.target.value).catch(() => {}); setLanguage(e.target.value); }}>
          {Object.entries(languages).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </select>
        {onClose && <button onClick={onClose} aria-label="Close explanation"><Icon name="close" /></button>}
      </div>
      <div className="clips">
        {images.filter(Boolean).map((src, i) => <img key={i} src={src} alt={`Highlighted part ${i + 1}`} />)}
      </div>
      <Ask where={where} blocks={blocks} language={language} onStart={voice.stop} />
      {given === undefined && <div className="choices">
        {CHOICES.map(([id, name, about]) => (
          <button key={id} className={choice === id ? "on" : ""} aria-pressed={choice === id}
                  onClick={() => { voice.stop(); setError(""); setChoice(id); }}>
            <span><Icon name={id} /></span>{name}
            {!choice && <small>{about}</small>}
          </button>
        ))}
      </div>}
      {error && <p className="status" role="alert">{error}</p>}
      {choice && !result && <div className="along-wait">
        <Waiting seconds={choice === "video" ? 90 : 10} message={choice === "video" ? "Writing the script, checking it, then drawing and reviewing each scene… up to 2 minutes" : "Looking at your highlight…"} />
      </div>}
      {cards && (
        <>
          <ol>
            {cards.map((card, i) => (
              <li key={i} className={i === voice.active ? "on" : ""} style={{ "--i": i }}>
                <button onClick={() => voice.play([{ text: `${card.heading}. ${card.line}`, voice: 1 }], i)}>
                  <span aria-hidden="true">{card.icon}</span>
                  <strong>{card.heading}</strong>
                  <small>{card.line}</small>
                </button>
              </li>
            ))}
          </ol>
          <button className="primary" onClick={() => (voice.active < 0 ? playCards() : voice.stop())}>
            {voice.active < 0 ? <><Icon name="play" /> Read the cards to me</> : <><Icon name="pause" /> Stop</>}
          </button>
          {voice.played && <Replay onClick={playCards} />}
        </>
      )}
      {result?.panels && <Story key={choice + language} kind={choice} story={result} voice={voice} />}
      {/* Folded and last, so what was asked for is what shows. */}
      {result?.facts?.length > 0 && (
        <details className="facts">
          <summary><Icon name="pin" /> Key points from your book ({result.facts.length})</summary>
          <ul>{result.facts.map((fact) => <li key={fact}>{fact}</li>)}</ul>
        </details>
      )}
    </div>
  );
}
