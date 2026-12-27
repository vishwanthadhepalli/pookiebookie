import { useCallback, useEffect, useRef, useState } from "react";
import { post } from "./api.js";
import BookPart from "./BookPart.jsx";
import Confetti from "./Confetti.jsx";
import Explain from "./Explain.jsx";
import TeachBack from "./TeachBack.jsx";
import Waiting from "./Waiting.jsx";
import Icon from "./Icon.jsx";
import Replay from "./Replay.jsx";

export default function Game({ learningId, chapter, number, done, onDone, onBack, onNext, onScore }) {
  const [teaching, setTeaching] = useState(false);
  const [party, setParty] = useState(false);
  const [reading, setReading] = useState(false);
  const replay = useRef(done); // no new points for a level finished earlier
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
      if (message.type === "done") {
        setParty(true);
        onDone();
      }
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
        {lesson.places?.length > 0 && <button onClick={() => setReading(true)}><Icon name="book" /> Book part</button>}
        {done && <span className="star" title="Completed"><Icon name="star" /></span>}
      </div>
      {teaching && <TeachBack learningId={learningId} chapter={chapter} number={number} onScore={onScore} onClose={() => setTeaching(false)} />}
      {reading && <BookPart learningId={learningId} chapterId={chapter.id} lesson={lesson} onClose={() => setReading(false)} />}
      <Explain question={question || lesson.must_understand} />
      {!game && <Waiting seconds={45} message={status.startsWith("Making") ? "" : status} />}
      {game && <p className="hint">{lesson.must_understand}</p>}
      {game && (
        <iframe ref={frame} key={game.key} srcDoc={game.html} sandbox="allow-scripts" title={lesson.name} />
      )}
      {game && !party && <Replay onClick={() => build()}>Play again</Replay>}
      {done && !party && <button className="next" onClick={onNext || onBack}>{onNext ? "Next level →" : "Back to the map →"}</button>}
      {party && (
        <div className="sheet-back">
          <Confetti />
          <div className="sheet win" role="dialog" aria-label="Level complete">
            <div className="trophy" aria-hidden="true"><Icon name="badge" /></div>
            <h3>Level complete!</h3>
            <p>{replay.current ? "Nice replay" : "+10 points"} · {lesson.name}</p>
            <button className="primary" autoFocus onClick={() => { setParty(false); setTeaching(true); }}><Icon name="mic" /> Explain it to Anu for 2 <Icon name="star" /></button>
            <Replay onClick={() => { setParty(false); replay.current = true; build(); }}>Play again</Replay>
            <button className="book" onClick={onNext || onBack}>{onNext ? "Next level →" : "See your path →"}</button>
            <button className="quiet" onClick={() => setParty(false)}>Stay here</button>
          </div>
        </div>
      )}
    </main>
  );
}
