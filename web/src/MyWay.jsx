import { useEffect, useState } from "react";
import { post, saveLanguage } from "./api.js";
import Icon from "./Icon.jsx";
import useVoice from "./useVoice.js";
import Waiting from "./Waiting.jsx";
import Words from "./Words.jsx";

// The speech service takes a few sentences at a time.
function pieces(text, limit = 500) {
  const out = [];
  for (const word of text.split(/\s+/)) {
    if (out.length && out[out.length - 1].length + word.length < limit) out[out.length - 1] += " " + word;
    else out.push(word);
  }
  return out;
}

function Lines({ learningId, chapterId, blocks, language }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(null); // the paragraph being read aloud
  const [heard, setHeard] = useState([]);
  const voice = useVoice(language, setError);

  useEffect(() => {
    post(`/api/learnings/${learningId}/chapters/${chapterId}/myway?language=${language}&blocks=${blocks.join()}`, {})
      .then(setData).catch((e) => setError(e.message));
  }, []);

  function hear(part) {
    if (reading === part.id && voice.active >= 0) return voice.stop();
    setReading(part.id);
    setHeard((old) => [...old, part.id]);
    voice.play(pieces(part.mine).map((text) => ({ text, voice: 1 })));
  }

  return (
    <>
      {error && <p className="status" role="alert">{error}</p>}
      {!data && !error && <div className="along-wait"><Waiting seconds={8} message="Making it easy for you…" /></div>}
      {data?.parts.map((part) => (
        <article key={part.id}>
          <p className="mine">{part.mine}</p>
          <Words words={part.words} />
          <button onClick={() => hear(part)}>
            {reading === part.id && voice.active >= 0 ? <><Icon name="pause" /> Stop</> : heard.includes(part.id) ? <><Icon name="replay" /> Replay</> : <><Icon name="sound" /> Hear it</>}
          </button>
          <details>
            <summary>Book's words</summary>
            <p>{part.book}</p>
          </details>
        </article>
      ))}
      {data?.left > 0 && <p className="status">Showing the first {data.parts.length}. Mark fewer to see the rest.</p>}
    </>
  );
}

// The marked paragraphs in everyday, code-mixed language.
export default function MyWay({ learningId, chapterId, blocks }) {
  const stored = localStorage.getItem("lang");
  const [language, setLanguage] = useState(stored && stored !== "en-IN" ? stored : "hie-IN");
  const [languages, setLanguages] = useState({});

  useEffect(() => { fetch("/api/languages").then((r) => r.json()).then(setLanguages).catch(() => {}); }, []);

  return (
    <div className="myway">
      <label className="written">Say it in
        <select value={language} onChange={(e) => { saveLanguage(e.target.value).catch(() => {}); setLanguage(e.target.value); }}>
          {Object.entries(languages).filter(([code]) => code !== "en-IN")
            .map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </select>
      </label>
      <Lines key={language} learningId={learningId} chapterId={chapterId} blocks={blocks} language={language} />
    </div>
  );
}
