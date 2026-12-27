import { useEffect, useRef, useState } from "react";
import Ask from "./Ask.jsx";
import Friend, { NAMES } from "./Friend.jsx";
import Icon from "./Icon.jsx";
import Progress from "./Progress.jsx";
import LanguagePick from "./LanguagePick.jsx";
import Replay from "./Replay.jsx";
import Waiting from "./Waiting.jsx";
import { post, send } from "./api.js";
import useRecorder from "./useRecorder.js";
import useVoice from "./useVoice.js";

// Shows the picture up to one step, with that step fading in. A new image restarts its movement.
function layered(svg, step) {
  const hide = Array.from({ length: 12 }, (_, i) => i + 1).filter((n) => step && n > step);
  const css = step ? `<style>${hide.map((n) => `[data-step="${n}"]`).join()}${hide.length ? "{display:none}" : ""}` +
    `[data-step="${step}"]{animation:in .7s ease-out}@keyframes in{from{opacity:0}to{opacity:1}}</style>` : "";
  const open = svg.indexOf(">") + 1;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.slice(0, open) + css + svg.slice(open));
}

const WAYS = { example: "an everyday example", analogy: "a comparison", steps: "tiny steps" };

// A lesson is planned in one language, so another language starts it afresh, with the same tutor.
export default function Tutor(props) {
  const [language, setLanguage] = useState(localStorage.getItem("lang") || "ta-IN");
  const [who, setWho] = useState(null); // 0 Arjun, 1 Anu
  return <Lesson key={language} {...props} language={language} onLanguage={setLanguage} who={who} setWho={setWho} />;
}

// One tutor, one small chunk at a time: they explain, it gets hidden, you say it back.
// Lives beside the book: `onBook` says which lines to light, or to cover up.
function Lesson({ learningId, chapterId, blocks, active, onBook, onClose, language, onLanguage, who, setWho }) {
  const [plan, setPlan] = useState(null);
  const [part, setPart] = useState(null);
  const [phase, setPhase] = useState("teach"); // teach, recall, feedback, end
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState("");
  const [doubt, setDoubt] = useState(null);
  const [sound, setSound] = useState(() => localStorage.getItem("sound") !== "off");
  const [error, setError] = useState("");
  const [marks, setMarks] = useState({}); // ideas said back, by chunk
  const voice = useVoice(language, setError);
  const speaking = useRef([]);
  const [picture, setPicture] = useState(null); // null while drawing, "" if there is none
  const [step, setStep] = useState(0); // how much of the picture to show; 0 for all of it
  const wanted = useRef(0); // a late drawing for an earlier chunk is dropped
  const { recording, start, stop } = useRecorder(hear, setError);
  const base = `/api/learnings/${learningId}/chapters/${chapterId}`;
  const query = `language=${language}&blocks=${blocks.join()}&tutor=${who}`;

  useEffect(() => {
    post(`${base}/play/plan?language=${language}&blocks=${blocks.join()}`, {}).then(setPlan).catch((e) => setError(e.message));
  }, []);

  function say(lines) {
    speaking.current = lines;
    if (sound) voice.play(lines.map((l) => ({ text: l.line, voice: who })));
  }

  function again(lines) {
    speaking.current = lines;
    voice.play(lines.map((l) => ({ text: l.line, voice: who })));
  }

  async function teach(number) {
    voice.unlock();
    voice.stop();
    setError("");
    setBusy(`${NAMES[who]} is getting ready…`);
    try {
      const data = await post(`${base}/tutor/start?${query}${number === undefined ? "" : `&number=${number}`}`, {});
      setPart(data);
      setPhase("teach");
      setAnswer("");
      setResult(null);
      say(data.lines);
      setStep(0);
      setPicture(null);
      const mine = ++wanted.current;
      post(`${base}/tutor/${data.number}/drawing?${query}`, {})
        .then((d) => mine === wanted.current && setPicture(d.svg))
        .catch(() => mine === wanted.current && setPicture(""));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  function hide() {
    voice.stop();
    setError("");
    setAnswer("");
    setPhase("recall");
    say([{ line: result ? "Now tell me just the parts you missed." : part.ask }]);
  }

  async function hear(blob) {
    setBusy("Listening to you…");
    try {
      const data = await send("/api/hear", blob);
      setAnswer((old) => `${old} ${data.text}`.trim());
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  async function check() {
    voice.unlock();
    voice.stop();
    setError("");
    setBusy(`${NAMES[who]} is checking…`);
    try {
      const data = await post(`${base}/tutor/${part.number}/recall?${query}`, { answer });
      setResult(data);
      setPhase("feedback");
      say([{ line: data.praise }, ...data.again].filter((l) => l.line));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  function move() {
    voice.stop();
    const got = result?.have || 0, total = result?.total || part.total;
    setMarks((old) => ({ ...old, [part.number]: { got: Math.max(got, old[part.number]?.got || 0), total } }));
    if (part.number + 1 < part.sections) return teach(part.number + 1);
    setPhase("end");
  }

  // One screen back: from a check to the explanation, from the explanation to the chunk before,
  // and from the first chunk to the plan. Lessons already made are saved, so this costs nothing.
  function back() {
    voice.stop();
    setError("");
    if (phase === "end") return teach(part.number);
    if (phase === "recall" && result) return setPhase("feedback");
    if (phase === "feedback" && result.done) return teach(part.number);
    if (phase !== "teach") {
      setPhase("teach");
      return say(part.lines);
    }
    if (part.number > 0) return teach(part.number - 1);
    wanted.current++;
    setPart(null);
    setResult(null);
  }

  const score = Object.values(marks).reduce((a, b) => ({ got: a.got + b.got, total: a.total + b.total }), { got: 0, total: 0 });
  const talking = voice.active >= 0;
  const line = speaking.current[voice.active];
  // The picture follows the line being said.
  useEffect(() => {
    if (phase === "teach" && talking) setStep(voice.active + 1);
    else if (!talking) setStep(0);
  }, [voice.active]);
  const mood = doubt === "listening" || doubt === "thinking" ? doubt : recording ? "listening" : busy ? "thinking"
    : phase === "end" || (phase === "feedback" && result.done) ? "cheer" : "happy";
  const hidden = phase === "recall";

  useEffect(() => {
    if (!active || !part || phase === "end") return onBook(null);
    const lit = line?.blocks || (phase === "teach" ? part.lines[0].blocks : []);
    onBook({ now: hidden ? [] : part.blocks.filter((b) => lit.includes(b.id)), cover: hidden });
  }, [active, part, phase, voice.active]);
  useEffect(() => () => onBook(null), []);
  useEffect(() => { if (!active) voice.stop(); }, [active]);

  return (
    <div className="play-book">
      <div className="top">
        {part && <button onClick={back} disabled={!!busy || recording}><Icon name="back" /> Back</button>}
        <strong>{part ? `${part.number + 1}/${part.sections} · ${part.title}` : plan?.title || "LearnInteract"}</strong>
        <button aria-pressed={sound} aria-label={sound ? "Turn voice off" : "Turn voice on"}
                onClick={() => { voice.stop(); localStorage.setItem("sound", sound ? "off" : "on"); setSound(!sound); }}>
          <Icon name={sound ? "sound" : "mute"} />
        </button>
        <button onClick={onClose} aria-label="Close"><Icon name="close" /></button>
      </div>
      {part && <progress max={part.sections} value={phase === "end" ? part.sections : part.number} aria-label="Chunks done" />}
      <LanguagePick label="Teach me in" value={language} onChange={onLanguage} disabled={!!busy || recording} />
      {error && <p className="status" role="alert">{error}</p>}
      {!plan && !error && <div className="along-wait"><Waiting message="Reading all you marked and planning…" /></div>}

      {plan && !part && (
        <div className="plan">
          <h3>You'll learn {plan.concepts.length === 1 ? "this idea" : `these ${plan.concepts.length} ideas`}</h3>
          <ol>{plan.concepts.map((c, i) => <li key={i}><strong>{c.name}</strong><small>{c.about}</small></li>)}</ol>
          <h3>Who should teach you?</h3>
          <div className="tutors">
            {NAMES.map((name, i) => (
              <button key={name} aria-pressed={who === i} className={who === i ? "on" : ""} onClick={() => setWho(i)}>
                <Friend who={i} mood={who === i ? "cheer" : "happy"} />{name}
              </button>
            ))}
          </div>
          {busy ? <div className="along-wait"><Waiting message={busy} /></div>
            : <button className="primary" disabled={who === null} onClick={() => teach()}>Start <Icon name="next" /></button>}
        </div>
      )}

      {part && busy && phase !== "recall" && <><p className="status" role="status">{busy}</p><Progress seconds={12} /></>}

      {part && (
        <div className="friends">
          <figure className={talking || doubt === "talking" ? "on" : ""}>
            <Friend who={who} mood={mood} talking={talking || doubt === "talking"} level={doubt ? undefined : voice.level} />
            <figcaption>{NAMES[who]}, your tutor</figcaption>
          </figure>
        </div>
      )}

      {part && phase === "teach" && (
        <>
          {picture === null && <><p className="status">Drawing it for you…</p><Progress seconds={25} /></>}
          {picture && <img className="drawing" src={layered(picture, step)} alt={`Moving picture of ${part.title}`} />}
          <div className="talk" aria-live="polite">
            {part.lines.map((l, i) => (
              <p key={i} className={"msg who1" + (step === i + 1 ? " on" : "")} onClick={() => setStep(i + 1)}>{l.line}</p>
            ))}
          </div>
          <Ask key={part.number} where={{ learning: learningId, chapter: chapterId, speaker: who }} blocks={blocks}
               language={language} onStart={voice.stop} onState={setDoubt} />
          <Replay onClick={() => again(part.lines)}>Replay the explanation</Replay>
          <button className="primary go-next" onClick={hide}>Next <Icon name="next" /></button>
        </>
      )}

      {part && hidden && (
        <div className="recall">
          <p className="msg who1">{result ? "Now tell me just the parts you missed." : part.ask}</p>
          <Replay onClick={() => again([{ line: result ? "Now tell me just the parts you missed." : part.ask }])}>Replay the question</Replay>
          <textarea rows="5" value={answer} maxLength={2000} disabled={recording} aria-label="What you remember"
                    placeholder="Say it or type it, in your own words. Any language." onChange={(e) => setAnswer(e.target.value)} />
          {busy ? <div className="along-wait"><Waiting message={busy} /></div> : (
            <>
              <button className={recording ? "recording" : ""} onClick={() => { voice.stop(); setError(""); recording ? stop() : start(); }}>
                {recording ? <><Icon name="stop" /> Listening… tap when done</> : <><Icon name="mic" /> Say it</>}
              </button>
              <button className="primary" disabled={!answer.trim() || recording} onClick={check}>Check me <Icon name="next" /></button>
              <button className="quiet" disabled={recording} onClick={move}>Skip for now</button>
            </>
          )}
        </div>
      )}

      {part && phase === "feedback" && (
        <div className="recall" aria-live="polite">
          <p className="msg who1">{result.praise}</p>
          <p className="you">You said: {answer}</p>
          <ul>
            {result.got.map((x, i) => <li key={"g" + i}><span className="yes"><Icon name="check" /></span> {x}</li>)}
            {result.wrong.map((x, i) => <li key={"w" + i}><span className="no"><Icon name="close" /></span> {x}</li>)}
            {result.missing.map((x, i) => <li key={"m" + i}><span className="no"><Icon name="plus" /></span> Missed: {x}</li>)}
          </ul>
          {result.coach && (result.coach.style || (result.coach.message && part.number + 1 < part.sections)) && (
            <p className="coach">
              <Icon name="idea" />
              <span>
                {result.coach.style && <strong>Trying a new way: {WAYS[result.coach.style]}</strong>}
                {result.coach.message}
              </span>
            </p>
          )}
          {result.again.length > 0 && <h4>Let me explain what you missed</h4>}
          {result.again.map((l, i) => <p key={i} className="msg who1">{l.line}</p>)}
          <Replay onClick={() => again([{ line: result.praise }, ...result.again].filter((l) => l.line))}>Replay the feedback</Replay>
          {!result.done && <button className="primary" onClick={hide}>Hide it, let me try again</button>}
          <button className={result.done ? "primary go-next" : "quiet"} onClick={move}>
            {result.may_move ? "Next" : "Skip for now"} <Icon name="next" />
          </button>
        </div>
      )}

      {phase === "end" && (
        <div className="play-end">
          <div className="trophy"><Icon name={score.got === score.total ? "badge" : "strong"} /></div>
          <h2>That's all you marked!</h2>
          <p>You said back {score.got} of {score.total} key ideas.</p>
          <button className="primary" onClick={() => { setMarks({}); teach(0); }}>Go through it again</button>
          <button onClick={onClose}>Close</button>
        </div>
      )}
    </div>
  );
}
