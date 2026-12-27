import { useEffect, useRef, useState } from "react";
import Friend from "./Friend.jsx";
import Icon from "./Icon.jsx";
import sample from "./sample.json";
import useVoice from "./useVoice.js";

// Saved speech, in the form the voice player wants.
async function recorded(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Couldn't play the sample voice.");
  const blob = await res.blob();
  return new Promise((done) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result.split(",")[1]);
    reader.readAsDataURL(blob);
  });
}

// A page of a textbook: tap a line and Anu explains just that one.
function Lesson({ language, start, onJoin, joinLabel }) {
  const lesson = sample.languages[language];
  const [error, setError] = useState("");
  const [at, setAt] = useState(null); // the marked line
  const [picked, setPicked] = useState(null); // the answer to the question
  const voice = useVoice(language, setError);
  const talking = voice.active >= 0;

  useEffect(() => voice.stop, []);

  // Once she has finished, bring the question into view.
  const task = useRef(null);
  useEffect(() => { task.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [at, talking]);

  // Called straight from the tap, so phones allow the sound.
  function explain(n) {
    setError("");
    setAt(n);
    voice.play([{ text: lesson.lines[n].text, voice: 1, load: () => recorded(`/sample/${language}-${n}.mp3`) }], n);
  }
  start.current = () => explain(0);

  return (
    <>
      <div className="leaf-tutor" aria-live="polite">
        <Friend who={1} talking={talking} level={voice.level}
                mood={picked === 0 ? "cheer" : picked === 1 ? "oops" : "happy"} />
        <p><b>Anu</b>{at === null ? "Tap a part you don't understand. I'll explain just that." : lesson.lines[at].text}</p>
      </div>
      <div className="leaf-page">
        <svg viewBox="0 0 320 110" role="img" aria-label="A student looking up at the top of a tower">
          <path d="M20 98 H300" stroke="#1e1830" strokeWidth="3" />
          <path d="M248 98 L256 12 H274 L282 98 Z" fill="#c2452d" />
          <circle cx="45" cy="60" r="9" fill="#1e1830" />
          <path d="M45 69 V84 M45 84 L37 97 M45 84 L53 97" stroke="#1e1830" strokeWidth="3" fill="none" />
          <path d="M52 59 L265 12" stroke="#4285f4" strokeWidth="2.5" strokeDasharray="6 5" />
          <path d="M52 59 H252" stroke="#6d6478" strokeWidth="2" strokeDasharray="3 5" />
          <path d="M100 59 A48 48 0 0 0 98.9 48.6" fill="none" stroke="#c2452d" strokeWidth="3" />
          <text x="128" y="24">line of sight</text>
          <text x="108" y="54">angle of elevation</text>
        </svg>
        {sample.page.map((text, i) => (
          <button key={i} className={"leaf-line" + (at === i ? " lit" : at === null && i === 0 ? " hint-here" : "")}
                  aria-pressed={at === i} onClick={() => explain(i)}>{text}</button>
        ))}
      </div>
      {error && <p className="status" role="alert">{error}</p>}

      {at !== null && !talking && (
        <div className="task" ref={task}>
          <strong>{lesson.question}</strong>
          <div className="answers">
            {lesson.options.map((o, i) => <button key={o} disabled={picked !== null} onClick={() => setPicked(i)}>{o}</button>)}
          </div>
          {picked !== null && (
            <>
              <p><span className={picked === 0 ? "yes" : "no"}><Icon name={picked === 0 ? "check" : "close"} /></span>
                {picked === 0 ? lesson.right : lesson.wrong}</p>
              <button className="primary" onClick={onJoin}>{joinLabel} <Icon name="next" /></button>
            </>
          )}
        </div>
      )}
    </>
  );
}

// A small ready-made lesson anyone can try before signing in. Nothing is sent to the models.
export default function Sample(props) {
  const [language, setLanguage] = useState("tae-IN");
  return (
    <section id="sample" className="try">
      <div className="try-languages">
        {Object.entries(sample.languages).map(([code, l]) => (
          <button key={code} className={code === language ? "on" : ""} aria-pressed={code === language}
                  onClick={() => setLanguage(code)}>{l.name}</button>
        ))}
      </div>
      <Lesson key={language} language={language} {...props} />
    </section>
  );
}
