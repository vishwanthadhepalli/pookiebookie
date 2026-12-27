import Friend from "./Friend.jsx";
import { useState } from "react";
import { createPortal } from "react-dom";
import { send } from "./api.js";
import BookPart from "./BookPart.jsx";
import Stars from "./Stars.jsx";
import useRecorder from "./useRecorder.js";
import Waiting from "./Waiting.jsx";
import Icon from "./Icon.jsx";
import LanguagePick from "./LanguagePick.jsx";

// The student teaches the lesson back to Anu, who says what they got and what to add.
export default function TeachBack({ learningId, chapter, number, onScore, onClose }) {
  const lesson = chapter.lessons[number];
  const [result, setResult] = useState(null);
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const [language, setLanguage] = useState(localStorage.getItem("lang") || "ta-IN");
  const { recording, start, stop, audio, alive } = useRecorder(check, setError);

  async function check(blob) {
    setThinking(true);
    const query = new URLSearchParams({ learning: learningId, chapter: chapter.id, number,
                                        language: localStorage.getItem("lang") || "ta-IN" });
    try {
      const data = await send(`/api/teach?${query}`, blob);
      onScore(number, data.best);
      if (!alive.current) return;
      setResult(data);
      audio.current.src = "data:audio/mpeg;base64," + data.audio;
      audio.current.play().catch(() => {});
    } catch (e) {
      setError(e.message);
    } finally {
      setThinking(false);
    }
  }

  function tap() {
    if (recording) return stop();
    setError("");
    setResult(null);
    start();
  }

  return createPortal(
    <div className="sheet-back teach" onClick={(e) => e.stopPropagation()}>
      <div className="sheet" role="dialog" aria-label="Explain it to Anu">
        <div className="pip" aria-hidden="true"><Friend who={1} mood={thinking ? "thinking" : recording ? "listening" : "happy"} /></div>
        <h3>{result ? ["Let's try once more", "You've got the idea!", "You taught it well!"][result.score] : `Teach me “${lesson.name}”`}</h3>
        <Stars count={(chapter.done[number] ? 1 : 0) + (result ? result.best : chapter.explained?.[number] || 0)} />
        <LanguagePick label="Anu replies in" value={language} onChange={setLanguage} disabled={recording || thinking} />
        {!result && !thinking && <p>Explain it in your own words, in any language. Imagine I've never heard of it.</p>}
        {thinking && <div className="teach-wait"><Waiting message="Anu is thinking about what you said…" /></div>}
        {error && <p className="status" role="alert">{error}</p>}
        {result && (
          <div className="verdict" aria-live="polite">
            <p className="you">You said: {result.said}</p>
            <p>{result.reply}</p>
            <ul>
              {result.got.map((x, i) => <li key={"g" + i}><span className="yes"><Icon name="check" /></span> {x}</li>)}
              {result.missed.map((x, i) => <li key={"m" + i}><span className="no"><Icon name="plus" /></span> {x}</li>)}
            </ul>
          </div>
        )}
        {!thinking && (
          <button className={"primary" + (recording ? " recording" : "")} onClick={tap}>
            {recording ? <><Icon name="stop" /> I'm done</> : <><Icon name="mic" /> {result ? "Try again" : "Start explaining"}</>}
          </button>
        )}
        {lesson.places?.length > 0 && <button className="book" onClick={() => setReading(true)}><Icon name="book" /> Check the book</button>}
        <button className="quiet" onClick={onClose}>Close</button>
      </div>
      {reading && <BookPart learningId={learningId} chapterId={chapter.id} lesson={lesson} onClose={() => setReading(false)} />}
    </div>,
    document.body,
  );
}
