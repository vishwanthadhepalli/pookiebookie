import { useEffect, useRef, useState } from "react";
import Ask from "./Ask.jsx";
import Friend, { NAMES } from "./Friend.jsx";
import { post } from "./api.js";
import useVoice from "./useVoice.js";
import Waiting from "./Waiting.jsx";
import Icon from "./Icon.jsx";

const STAGES = ["Learn", "Assess", "Relearn", "Improve", "Assess again", "Confident"];
// Shown when the coach's own line can't be used.
const MOVES = { reteach: "Let me explain that one a different way.", fast: "You're quick, so let's speed up.",
                slow: "Let's take it a bit slower.", normal: "On to the next part." };

// Lives beside the book: `onBook` says which line to light, offer for tapping, or cover up.
export default function Play({ learningId, chapterId, blocks, active, onBook, onClose }) {
  const [language] = useState(localStorage.getItem("lang") || "ta-IN");
  const [part, setPart] = useState(null);
  const [queue, setQueue] = useState([]);
  const [at, setAt] = useState(0);
  const [tries, setTries] = useState(0);
  const [chat, setChat] = useState([]);
  const [solved, setSolved] = useState(false);
  const [yellow, setYellow] = useState(new Set());
  const [sound, setSound] = useState(() => localStorage.getItem("sound") !== "off");
  const [react, setReact] = useState(null); // the characters' reaction to the last answer
  const [doubt, setDoubt] = useState(null); // listening, thinking or talking about a doubt
  const [error, setError] = useState("");
  const [finished, setFinished] = useState(0); // seconds taken, once done
  const [coach, setCoach] = useState(null); // the coach's next move: { coach, part }
  const [plan, setPlan] = useState(null); // the concepts, shown before teaching starts
  const [starting, setStarting] = useState(false);
  const [more, setMore] = useState(0); // lines of this step still waiting for a tap
  const [lit, setLit] = useState([]); // the blocks being explained right now
  const [right, setRight] = useState(0); // correct answers in the assessment
  const started = useRef(0);
  const end = useRef(null);
  const voice = useVoice(language, setError);
  const base = `/api/learnings/${learningId}/chapters/${chapterId}`;
  const step = queue[at];
  const task = step?.task && (tries === 1 ? step.task.retry : step.task);

  function load(data) {
    setChat([]);
    setYellow(new Set());
    setRight(0);
    setAt(0);
    setTries(0);
    setSolved(false);
    setFinished(0);
    setCoach(null);
    setPart(data);
    setQueue(data.steps);
    started.current = Date.now();
  }

  const query = `language=${language}&blocks=${blocks.join()}`;
  useEffect(() => {
    post(`${base}/play/plan?${query}`, {}).then(setPlan).catch((e) => setError(e.message));
  }, []);

  function begin() {
    voice.unlock();
    setStarting(true);
    setError("");
    post(`${base}/play/start?${query}`, {}).then(load).catch((e) => { setStarting(false); setError(e.message); });
  }

  const speaking = useRef([]); // the lines being read aloud, to light their source as each starts
  const say = (lines) => {
    setChat((old) => [...old, ...lines]);
    const aloud = lines.filter((l) => l.who < 2);
    const source = lines.find((l) => l.blocks);
    if (source) setLit(source.blocks);
    if (sound) {
      speaking.current = aloud;
      voice.play(aloud.map((l) => ({ text: l.line, voice: l.who })));
    }
  };
  useEffect(() => {
    const line = speaking.current[voice.active];
    if (line?.blocks) setLit(line.blocks);
  }, [voice.active]);

  useEffect(() => {
    if (!step) return;
    setTries(0);
    setReact(null);
    setSolved(!step.task);
    const block = part.blocks.find((b) => b.id === step.block);
    if (step.quiz) return say(step.say);
    const lines = step.say.length ? step.say
      : [{ who: 1, line: /image|photo|figure|diagram/i.test(block.tag) ? "Look at this picture" : block.text, blocks: [block.id] }];
    // Read aloud, the highlight follows the voice; silent, one line comes per tap so it can't race ahead.
    const now = sound ? lines : lines.slice(0, 1);
    setMore(lines.length - now.length);
    say(now);
  }, [queue, at]);

  useEffect(() => { end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [chat, solved, tries, voice.active < 0]);

  function answer(value, label) {
    const you = { who: 2, line: label };
    setReact(value === task.answer ? "cheer" : "oops");
    if (step.quiz) { // one try, no hints: this is what shows whether it stuck
      if (value === task.answer) setRight((n) => n + 1);
      else setYellow((old) => new Set(old).add(step.block));
      say([you, { who: 1, line: value === task.answer ? "Got it" : "We'll work on this one", mark: value === task.answer }]);
      setSolved(true);
    } else if (value === task.answer) {
      say([you, { who: 1, line: "Super!", mark: true }]);
      setSolved(true);
    } else if (tries === 0) {
      say([you, { who: 1, line: step.task.why, mark: false }]);
      setTries(1);
    } else {
      const correct = task.type === "tapline" ? "the lit line" : task.options[task.answer];
      say([you, { who: 1, line: `Answer: ${correct}` }, { who: 3, line: step.task.quote }]);
      setSolved(true);
    }
  }

  function nextLine() {
    const line = step.say[step.say.length - more];
    setMore(more - 1);
    say([line]);
  }

  function next() {
    voice.stop();
    if (at + 1 < queue.length) return setAt(at + 1);
    // Learning is over: now the assessment, with questions not seen in practice.
    const quiz = part.quiz.map((q) => ({ ...q, quiz: true, say: [] }));
    if (quiz.length && !step.quiz) {
      quiz[0].say = [{ who: 0, line: "Check time! One try each, no hints." }];
      setChat([]);
      setQueue(quiz);
      return setAt(0);
    }
    const seconds = Math.round((Date.now() - started.current) / 1000);
    setFinished(seconds || 1);
    report(seconds || 1);
  }

  // Tell the coach how it went; it answers with what to do next.
  function report(seconds) {
    setError("");
    post(`${base}/play/${part.number}/next?${query}`,
         { yellow: [...yellow], seconds, reteach: part.reteach, right, of: step.quiz ? queue.length : 0 })
      .then(setCoach)
      .catch((e) => setError(e.message));
  }

  const talking = voice.active >= 0;
  const speaker = speaking.current[voice.active]?.who;
  // Read aloud, a line appears as it is spoken, not all at once.
  const later = talking ? speaking.current.slice(voice.active + 1) : [];
  const picking = task?.type === "tapline" && !solved && !talking;
  const cast = [0, 1].map((who) => {
    const speaks = doubt ? doubt === "talking" && who === 1 : talking && speaker === who;
    const mood = doubt === "listening" || doubt === "thinking" ? doubt
      : (finished ? (coach?.confident ? "cheer" : "happy") : react) || (talking && !speaks ? "listening" : "happy");
    return { who, mood, speaks };
  });
  const total = part?.blocks.length || 1;
  const covered = finished || step?.quiz ? total : new Set(queue.slice(0, at).map((s) => s.block)).size;
  const block = step && part.blocks.find((b) => b.id === step.block);
  const relearning = part && part.reteach !== null;
  const stage = finished && coach?.confident ? 5 : step?.quiz ? (relearning ? 4 : 1)
    : relearning ? (solved ? 3 : 2) : 0;

  useEffect(() => {
    onBook(active && step && !finished ? {
      now: step.quiz || picking ? [] : part.blocks.filter((b) => lit.includes(b.id)), cover: !!step.quiz && !picking,
      picks: picking ? part.blocks : null, onPick: (id) => answer(id, "This line") } : null);
  }, [active, part, queue, at, tries, picking, finished, sound, lit]);
  useEffect(() => () => onBook(null), []);
  useEffect(() => { if (!active) voice.stop(); }, [active]);

  return (
    <div className="play-book">
      <div className="top">
        <strong>{part ? `${part.number + 1}/${part.sections} · ${part.title}` : plan?.title || "LearnInteract"}</strong>
        <button aria-pressed={sound} aria-label={sound ? "Turn voice off" : "Turn voice on"}
                onClick={() => { voice.stop(); localStorage.setItem("sound", sound ? "off" : "on"); setSound(!sound); }}>
          <Icon name={sound ? "sound" : "mute"} />
        </button>
        <button onClick={onClose} aria-label="Close"><Icon name="close" /></button>
      </div>
      <progress max={total} value={covered} aria-label="Part of this section covered" />
      {part && (
        <ol className="stages">
          {STAGES.map((name, i) => <li key={name} aria-current={i === stage ? "step" : undefined}>{name}</li>)}
        </ol>
      )}
      {part && (
        <div className="friends">
          {cast.map((c) => (
            <figure key={c.who} className={c.speaks ? "on" : ""}>
              <Friend who={c.who} mood={c.mood} talking={c.speaks} level={doubt ? undefined : voice.level} />
              <figcaption>{NAMES[c.who]}</figcaption>
            </figure>
          ))}
        </div>
      )}
      {error && <p className="status" role="alert">{error}</p>}
      {!plan && !error && <div className="along-wait"><Waiting message="Reading all you marked and planning…" /></div>}
      {plan && !part && (starting
        ? <div className="along-wait"><Waiting message="Getting your first concept ready…" /></div>
        : (
          <div className="plan">
            <h3>You'll learn {plan.concepts.length === 1 ? "this idea" : `these ${plan.concepts.length} ideas`}</h3>
            <ol>
              {plan.concepts.map((c, i) => (
                <li key={i}><strong>{c.confident && <Icon name="star" />} {c.name}</strong><small>{c.about}</small></li>
              ))}
            </ol>
            <button className="primary" onClick={begin}>Start <Icon name="next" /></button>
          </div>
        ))}
      {step && !finished && (
        <>
          <div className="talk" aria-live="polite">
            {chat.filter((m) => !later.includes(m)).slice(-6).map((m, i, shown) => (
              <p key={chat.length - later.length - shown.length + i} className={"msg who" + m.who} onClick={() => m.blocks && setLit([...m.blocks])}>
                {m.who < 2 && <b>{NAMES[m.who]}</b>}
                {m.mark !== undefined && <span className={m.mark ? "yes" : "no"}><Icon name={m.mark ? "check" : "close"} /></span>}
                {m.who === 3 ? <><Icon name="book" /> “{m.line}”</> : m.line}
              </p>
            ))}
            {task && !solved && !more && !talking && (
              <div className="task">
                <strong>{task.type === "swipe" ? "True or false? " : task.type === "tapline" ? "Tap it on the page: " : ""}{task.question}</strong>
                <div className="answers">
                  {task.type === "guess" && task.options.map((o, i) => <button key={o} onClick={() => answer(i, o)}>{o}</button>)}
                  {task.type === "swipe" && ["True", "False"].map((o, i) => <button key={o} onClick={() => answer(i, o)}>{o}</button>)}
                </div>
              </div>
            )}
            <span ref={end} />
          </div>
          {!step.quiz && (
            <Ask key={step.block} where={{ learning: learningId, chapter: chapterId }} blocks={[step.block]}
                 language={language} onStart={voice.stop} onState={setDoubt} />
          )}
          {talking && task && !solved && <button onClick={voice.stop}>Skip the voice <Icon name="next" /></button>}
          {more > 0 && !step.quiz && <button className="primary" onClick={nextLine}>Next line <Icon name="next" /></button>}
          {solved && !(more > 0 && !step.quiz) && <button className="primary" onClick={next}>Next <Icon name="next" /></button>}
        </>
      )}
      {finished > 0 && (
        <div className="play-end">
          <div className="trophy"><Icon name={coach?.confident ? "badge" : "strong"} /></div>
          <h2>{part.reteach === null ? `Part ${part.number + 1} of ${part.sections} covered` : "Re-learn done"}</h2>
          {step?.quiz && <p>Assessment: {right} of {queue.length} right</p>}
          {coach && <p>{coach.confident ? "You're confident on this one" : coach.left ? `Ideas still to master: ${coach.left}` : "Too few questions to be sure"} · confident in {coach.sure} of {part.sections} parts</p>}
          {!coach && !error && <Waiting message="Your coach is thinking…" />}
          {!coach && error && <button className="primary" onClick={() => report(finished)}>Try again</button>}
          {coach?.part && (
            <p className="msg who1"><b>Coach</b>
              {coach.coach.message || MOVES[coach.coach.action === "reteach" ? "reteach" : coach.coach.pace]}
            </p>
          )}
          {coach?.part && (
            <button className="primary" onClick={() => load(coach.part)}>
              {coach.coach.action === "reteach" ? "Relearn it" : "Next part"} <Icon name="next" />
            </button>
          )}
          {coach && !coach.part && <h2>You've covered what you marked!</h2>}
          <button onClick={onClose}>{coach?.part ? "Stop for now" : "Close"}</button>
        </div>
      )}
    </div>
  );
}
