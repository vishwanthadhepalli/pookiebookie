import { useEffect, useState } from "react";
import Friend, { NAMES } from "./Friend.jsx";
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

function Lesson({ language }) {
  const lesson = sample.languages[language];
  const [error, setError] = useState("");
  const [heard, setHeard] = useState(0); // how many lines have been spoken
  const [picked, setPicked] = useState(null);
  const voice = useVoice(language, setError);
  const talking = voice.active >= 0;
  const line = talking ? lesson.lines[voice.active] : null;
  const done = !talking && heard === lesson.lines.length;

  useEffect(() => { if (talking) setHeard((n) => Math.max(n, voice.active + 1)); }, [voice.active]);

  function play() {
    setError("");
    setPicked(null);
    setHeard(0);
    voice.play(lesson.lines.map((l, n) => ({ text: l.text, voice: l.who, load: () => recorded(`/sample/${language}-${n}.mp3`) })));
  }

  function skip() {
    voice.stop();
    setHeard(lesson.lines.length);
  }

  return (
    <div className="sample">
      <div className="sample-page">
        <svg viewBox="0 0 320 150" role="img" aria-label="A student looking up at the top of a tower">
          <path d="M20 130 H300" stroke="#1e1830" strokeWidth="3" />
          <path d="M248 130 L256 30 H274 L282 130 Z" fill="#c2452d" />
          <circle cx="45" cy="88" r="9" fill="#1e1830" />
          <path d="M45 97 V115 M45 115 L37 130 M45 115 L53 130" stroke="#1e1830" strokeWidth="3" fill="none" />
          <path d="M52 87 L265 30" stroke="#4285f4" strokeWidth="2.5" strokeDasharray="6 5" />
          <path d="M52 87 H252" stroke="#6d6478" strokeWidth="2" strokeDasharray="3 5" />
          <path d="M100 87 A48 48 0 0 0 98.4 74.6" fill="none" stroke="#c2452d" strokeWidth="3" />
          <text x="130" y="48">line of sight</text>
          <text x="106" y="81">angle of elevation</text>
        </svg>
        {sample.page.map((text, i) => <p key={i} className={line?.block === i ? "lit" : ""}>{text}</p>)}
      </div>

      <div className="sample-talk">
        <div className="friends">
          {[0, 1].map((who) => (
            <figure key={who} className={line?.who === who ? "on" : ""}>
              <Friend who={who} talking={line?.who === who} level={voice.level}
                      mood={picked !== null ? (picked === 0 ? "cheer" : "oops") : line && line.who !== who ? "listening" : "happy"} />
              <figcaption>{NAMES[who]}</figcaption>
            </figure>
          ))}
        </div>
        {heard === 0 && !talking && <button className="primary" onClick={play}><Icon name="play" /> Play the sample lesson</button>}
        <div className="sample-lines" aria-live="polite">
          {/* one line at a time while it plays, the whole chat afterwards */}
          {lesson.lines.slice(0, heard).slice(talking ? -2 : 0).map((l) => (
            <p key={l.text} className={"msg who" + l.who}><b>{NAMES[l.who]}</b>{l.text}</p>
          ))}
        </div>
        {error && <p className="status" role="alert">{error}</p>}
        {done && (
          <div className="task">
            <strong>{lesson.question}</strong>
            <div className="answers">
              {lesson.options.map((o, i) => <button key={o} disabled={picked !== null} onClick={() => setPicked(i)}>{o}</button>)}
            </div>
            {picked !== null && (
              <p className="msg who1"><span className={picked === 0 ? "yes" : "no"}><Icon name={picked === 0 ? "check" : "close"} /></span>
                {picked === 0 ? lesson.right : lesson.wrong}</p>
            )}
          </div>
        )}
        {(talking || heard > 0) && (
          <div className="answers">
            {!done && <button onClick={skip}>Skip to the question <Icon name="next" /></button>}
            {done && <button onClick={play}><Icon name="replay" /> Play again</button>}
          </div>
        )}
      </div>
    </div>
  );
}

// A small ready-made lesson anyone can try before signing in. Nothing is sent to the models.
export default function Sample() {
  const [language, setLanguage] = useState("ta-IN");
  return (
    <section id="sample">
      <h3>Try it now, no sign-in</h3>
      <div className="sample-languages">
        {Object.entries(sample.languages).map(([code, l]) => (
          <button key={code} className={code === language ? "on" : ""} aria-pressed={code === language}
                  onClick={() => setLanguage(code)}>{l.name}</button>
        ))}
      </div>
      <Lesson key={language} language={language} />
    </section>
  );
}
