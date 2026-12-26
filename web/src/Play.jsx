import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Ask from "./Ask.jsx";
import { api, fetchFile, post } from "./api.js";
import { drawPages, style } from "./BookPart.jsx";
import useVoice from "./useVoice.js";
import Waiting from "./Waiting.jsx";

const NAMES = ["Pip", "Ola"];
// Shown when the coach's own line can't be used.
const MOVES = { reteach: "Let me explain that one a different way.", fast: "You're quick, so let's speed up.",
                slow: "Let's take it a bit slower.", normal: "On to the next part." };

// The page the chat is on, with a spotlight on the part being talked about.
function Spot({ page, blocks, now, picking, onPick }) {
  const view = useRef(null), sheet = useRef(null);
  const block = blocks.find((b) => b.id === now);
  useEffect(() => {
    sheet.current.prepend(page.element);
    const top = block.box[1] * sheet.current.clientHeight - view.current.clientHeight / 3;
    view.current.scrollTo({ top, behavior: "smooth" });
    return () => page.element.remove();
  }, [page, now]);
  return (
    <div className="spot-view" ref={view}>
      <div className="leaf" ref={sheet}>
        {!picking && <span className="spot" style={style(block.box)} />}
        {picking && blocks.filter((b) => b.page === page.number).map((b) => (
          <button key={b.id} className="pick" style={style(b.box)} aria-label={b.text.slice(0, 80)}
                  onClick={() => onPick(b.id)} />
        ))}
      </div>
    </div>
  );
}

export default function Play({ learningId, chapterId, onClose }) {
  const [language] = useState(localStorage.getItem("lang") || "ta-IN");
  const [part, setPart] = useState(null);
  const [pages, setPages] = useState(null);
  const [queue, setQueue] = useState([]);
  const [at, setAt] = useState(0);
  const [tries, setTries] = useState(0);
  const [chat, setChat] = useState([]);
  const [solved, setSolved] = useState(false);
  const [yellow, setYellow] = useState(new Set());
  const [sound, setSound] = useState(false);
  const [error, setError] = useState("");
  const [finished, setFinished] = useState(0); // seconds taken, once done
  const [coach, setCoach] = useState(null); // the coach's next move: { coach, part }
  const started = useRef(0);
  const end = useRef(null);
  const voice = useVoice(language, setError);
  const base = `/api/learnings/${learningId}/chapters/${chapterId}`;
  const step = queue[at];
  const task = step?.task && (tries === 1 ? step.task.retry : step.task);

  // Draw the pages a part needs, then start it fresh.
  async function load(data) {
    const blob = await fetchFile(`${base}/file`);
    const drawn = await drawPages(blob, [...new Set(data.blocks.map((b) => b.page))]);
    setChat([]);
    setYellow(new Set());
    setAt(0);
    setTries(0);
    setSolved(false);
    setFinished(0);
    setCoach(null);
    setPages(drawn);
    setPart(data);
    setQueue(data.steps);
    started.current = Date.now();
  }

  useEffect(() => {
    post(`${base}/play/start?language=${language}`, {}).then(load).catch((e) => setError(e.message));
  }, []);

  const say = (lines) => {
    setChat((old) => [...old, ...lines]);
    if (sound) voice.play(lines.filter((l) => l.who < 2).map((l) => ({ text: l.line, voice: l.who })));
  };

  useEffect(() => {
    if (!step) return;
    setTries(0);
    setSolved(!step.task);
    const block = part.blocks.find((b) => b.id === step.block);
    say(step.say.length ? step.say
      : [{ who: 1, line: /image|photo|figure|diagram/i.test(block.tag) ? "👆 Look at this picture" : block.text }]);
  }, [queue, at]);

  useEffect(() => { end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [chat, solved, tries]);

  function answer(value, label) {
    const you = { who: 2, line: label };
    if (value === task.answer) {
      say([you, { who: 1, line: "✅ Super!" }]);
      setSolved(true);
    } else if (tries === 0) {
      say([you, { who: 1, line: `❌ ${step.task.why}` }]);
      setTries(1);
    } else {
      const right = task.type === "tapline" ? "the lit line" : task.options[task.answer];
      say([you, { who: 1, line: `Answer: ${right}` }, { who: 3, line: step.task.quote }]);
      setSolved(true);
      setYellow((old) => new Set(old).add(step.block));
    }
  }

  function next() {
    voice.stop();
    if (at + 1 < queue.length) return setAt(at + 1);
    const seconds = Math.round((Date.now() - started.current) / 1000);
    setFinished(seconds || 1);
    report(seconds || 1);
  }

  // Tell the coach how it went; it answers with what to do next.
  function report(seconds) {
    setError("");
    post(`${base}/play/${part.number}/next?language=${language}`,
         { yellow: [...yellow], seconds, reteach: part.reteach })
      .then(setCoach)
      .catch((e) => setError(e.message));
  }

  const picking = task?.type === "tapline" && !solved;
  const total = part?.blocks.length || 1;
  const covered = finished ? total : new Set(queue.slice(0, at).map((s) => s.block)).size;
  const block = step && part.blocks.find((b) => b.id === step.block);

  return createPortal(
    <div className="reader play-book" role="dialog" aria-label="Play chapter">
      <div className="top">
        <strong>{part?.title || "Play chapter"}</strong>
        <button aria-pressed={sound} onClick={() => { voice.stop(); setSound(!sound); }}>{sound ? "🔊" : "🔇"}</button>
        <button onClick={onClose} aria-label="Close">✕</button>
      </div>
      <progress max={total} value={covered} aria-label="Part of this section covered" />
      {error && <p className="status" role="alert">{error}</p>}
      {!part && !error && <div className="along-wait"><Waiting message="Making your chat…" /></div>}
      {step && !finished && (
        <>
          <Spot page={pages.find((p) => p.number === block.page)} blocks={part.blocks} now={step.block}
                picking={picking} onPick={(id) => answer(id, "👆 This line")} />
          <div className="talk" aria-live="polite">
            {chat.slice(-6).map((m, i) => (
              <p key={chat.length - i} className={"msg who" + m.who}>
                {m.who < 2 && <b>{NAMES[m.who]}</b>}
                {m.who === 3 ? `📖 “${m.line}”` : m.line}
              </p>
            ))}
            {task && !solved && (
              <div className="task">
                <strong>{task.type === "swipe" ? "True or false? " : task.type === "tapline" ? "Tap it on the page: " : ""}{task.question}</strong>
                <div className="answers">
                  {task.type === "guess" && task.options.map((o, i) => <button key={o} onClick={() => answer(i, o)}>{o}</button>)}
                  {task.type === "swipe" && ["👍 True", "👎 False"].map((o, i) => <button key={o} onClick={() => answer(i, o)}>{o}</button>)}
                </div>
              </div>
            )}
            <span ref={end} />
          </div>
          <Ask key={step.block} where={{ learning: learningId, chapter: chapterId }} blocks={[step.block]}
               language={language} onStart={voice.stop} />
          {solved && <button className="primary" onClick={next}>Next ▸</button>}
        </>
      )}
      {finished > 0 && (
        <div className="play-end">
          <div className="trophy">{yellow.size ? "💪" : "🏆"}</div>
          <h2>{part.reteach === null ? `Section ${part.number + 1} of ${part.sections} covered` : "Re-learn done"}</h2>
          <p>{yellow.size ? `${yellow.size} to get better at` : "Everything is green!"}</p>
          {!coach && !error && <Waiting message="Your coach is thinking…" />}
          {!coach && error && <button className="primary" onClick={() => report(finished)}>Try again</button>}
          {coach?.part && (
            <p className="msg who1"><b>Coach</b>
              {coach.coach.message || MOVES[coach.coach.action === "reteach" ? "reteach" : coach.coach.pace]}
            </p>
          )}
          {coach?.part && (
            <button className="primary" onClick={() => load(coach.part).catch((e) => setError(e.message))}>
              {coach.coach.action === "reteach" ? "Learn it again ▸" : "Next section ▸"}
            </button>
          )}
          {coach && !coach.part && <h2>🎉 Chapter complete!</h2>}
          <button onClick={onClose}>{coach?.part ? "Stop for now" : "Close"}</button>
        </div>
      )}
    </div>,
    document.body,
  );
}
