import { useCallback, useEffect, useRef, useState } from "react";
import { post } from "./api.js";
import Explain from "./Explain.jsx";

export default function Game({ learningId, chapter, number, done, onDone, onBack }) {
  const lesson = chapter.lessons[number];
  const url = `/api/learnings/${learningId}/chapters/${chapter.id}/lessons/${number}/game`;
  const frame = useRef(null);
  const fixes = useRef(0);
  const [game, setGame] = useState(null); // {html, key} once the game is ready
  const [status, setStatus] = useState("");
  const [question, setQuestion] = useState("");

  const build = useCallback(async (error = "") => {
    setGame(null);
    setQuestion("");
    setStatus(error ? "That game crashed. Fixing it…" : "Making your game… the first time takes under a minute.");
    try {
      const { html } = await post(url, { error });
      setStatus("");
      setGame({ html, key: Date.now() });
    } catch (e) {
      setStatus(e.message);
    }
  }, [url]);

  useEffect(() => { build(); }, [build]);

  useEffect(() => {
    function hear(event) {
      if (event.source !== frame.current?.contentWindow) return;
      const message = event.data || {};
      if (message.type === "question") setQuestion(String(message.text).slice(0, 600));
      if (message.type === "done") onDone();
      // Two automatic fixes at most, so a bad game can't loop and spend credits.
      if (message.type === "error" && fixes.current < 2) {
        fixes.current += 1;
        build(String(message.message).slice(0, 500));
      }
    }
    addEventListener("message", hear);
    return () => removeEventListener("message", hear);
  }, [build, onDone]);

  return (
    <main className="play">
      <div className="top">
        <button onClick={onBack}>← Map</button>
        <strong>{number + 1}. {lesson.name}</strong>
        {done && <span className="star" title="Completed">★</span>}
      </div>
      <Explain question={question || lesson.must_understand} />
      {status && <p className="status" role="status">{status}</p>}
      {!status && <p className="hint">{lesson.must_understand}</p>}
      {game && (
        <iframe ref={frame} key={game.key} srcDoc={game.html} sandbox="allow-scripts" title={lesson.name} />
      )}
      {done && <button className="next" onClick={onBack}>Lesson done! Back to the map →</button>}
    </main>
  );
}
