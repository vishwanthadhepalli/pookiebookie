import { useEffect, useState } from "react";
import { post } from "./api.js";
import Icon from "./Icon.jsx";
import LanguagePick from "./LanguagePick.jsx";
import Replay from "./Replay.jsx";
import useVoice from "./useVoice.js";
import Waiting from "./Waiting.jsx";

const LEVELS = [["should", "Should write", "The must-have points"], ["good", "Good to write", "Earns more marks"],
                ["best", "Best to write", "Makes it stand out"]];

// The speech service takes a short piece at a time.
const short = (text) => text.match(/.{1,580}(\s|$)/g) || [text];

function Answer({ learningId, chapterId, blocks, language, asked, active }) {
  const [made, setMade] = useState(null);
  const [error, setError] = useState("");
  const voice = useVoice(language, setError);

  useEffect(() => {
    post(`/api/learnings/${learningId}/chapters/${chapterId}/model-answer?language=${language}&blocks=${blocks.join()}`,
         { question: asked }).then(setMade).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { if (!active) voice.stop(); }, [active]);

  if (error && !made) return <p className="status" role="alert">{error}</p>;
  if (!made) return <div className="along-wait"><Waiting seconds={10} message="Writing a model answer…" /></div>;
  const read = () => voice.play([made.question, ...LEVELS.flatMap(([id, name]) => (made[id].length ? [`${name}. ${made[id].join(" ")}`] : []))]
    .flatMap(short).map((text) => ({ text: text.trim(), voice: 1 })));
  return (
    <>
      {error && <p className="status" role="alert">{error}</p>}
      <h3 className="asked">{made.question}</h3>
      {LEVELS.map(([id, name, about]) => made[id].length > 0 && (
        <section key={id} className={"level " + id}>
          <h4>{name} <small>{about}</small></h4>
          <ul>{made[id].map((line) => <li key={line}>{line}</li>)}</ul>
        </section>
      ))}
      {made.keywords.length > 0 && (
        <section className="keywords">
          <h4>Related keywords</h4>
          <ul>{made.keywords.map(({ word, in_text }) => <li key={word} className={in_text ? "" : "beyond"}>{word}</li>)}</ul>
          {made.keywords.some((k) => !k.in_text) && <small>Dotted ones are not in the part you selected.</small>}
        </section>
      )}
      <button className="primary" onClick={() => (voice.active >= 0 ? voice.stop() : read())}>
        {voice.active >= 0 ? <><Icon name="pause" /> Stop</> : <><Icon name="sound" /> Read it to me</>}
      </button>
      {voice.played && <Replay onClick={read} />}
      <small className="status">Written by AI. Check it with your book and your teacher.</small>
    </>
  );
}

// What to write in the exam about the marked part, or for a question of your own.
export default function ModelAnswer(props) {
  const [language, setLanguage] = useState("en-IN"); // exam answers are usually written in English
  const [typed, setTyped] = useState("");
  const [asked, setAsked] = useState("");
  return (
    <div className="model-answer">
      <LanguagePick label="Write it in" value={language} onChange={setLanguage} />
      <form onSubmit={(e) => { e.preventDefault(); setAsked(typed.trim()); }}>
        <input value={typed} maxLength={300} onChange={(e) => setTyped(e.target.value)}
               aria-label="Your question" placeholder="Your question (optional)" />
        <button disabled={typed.trim() === asked}>Answer it</button>
      </form>
      <Answer key={language + asked} language={language} asked={asked} {...props} />
    </div>
  );
}
