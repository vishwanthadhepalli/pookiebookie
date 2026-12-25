import { useEffect, useRef, useState } from "react";
import { post } from "./api.js";
import Waiting from "./Waiting.jsx";

// Picture cards for a highlighted part, read aloud one by one.
export default function ReadAlong({ image, onClose }) {
  const [languages, setLanguages] = useState({});
  const [language, setLanguage] = useState(localStorage.getItem("lang") || "ta-IN");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [active, setActive] = useState(-1);
  const audio = useRef(null);
  const run = useRef(0); // bumping it stops whatever is playing

  useEffect(() => { fetch("/api/languages").then((r) => r.json()).then(setLanguages).catch(() => {}); }, []);

  function stop() {
    run.current += 1;
    audio.current?.pause();
    setActive(-1);
  }

  useEffect(() => {
    let current = true;
    stop();
    setResult(null);
    setError("");
    post("/api/visualise", { image, language })
      .then((data) => current && setResult(data))
      .catch((e) => current && setError(e.message));
    return () => { current = false; run.current += 1; audio.current?.pause(); };
  }, [image, language]);

  async function play(from, to) {
    stop();
    const mine = run.current;
    try {
      for (let i = from; i <= to && mine === run.current; i++) {
        setActive(i);
        const card = result.cards[i];
        const { audio: data } = await post("/api/speak", { text: `${card.heading}. ${card.line}`, language });
        if (mine !== run.current) return;
        audio.current = new Audio("data:audio/mpeg;base64," + data);
        await audio.current.play();
        await new Promise((done) => { audio.current.onended = audio.current.onpause = done; });
      }
      if (mine === run.current) setActive(-1);
    } catch (e) {
      setError(e.message);
      setActive(-1);
    }
  }

  return (
    <div className="along" role="dialog" aria-label="Explanation">
      <div className="top">
        <strong>{result?.title || "Making your picture…"}</strong>
        <select aria-label="Language" value={language}
                onChange={(e) => { localStorage.setItem("lang", e.target.value); setLanguage(e.target.value); }}>
          {Object.entries(languages).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </select>
        <button onClick={onClose} aria-label="Close explanation">✕</button>
      </div>
      <img src={image} alt="The part you highlighted" />
      {error && <p className="status" role="alert">{error}</p>}
      {!result && !error && <div className="along-wait"><Waiting message="Looking at your highlight…" /></div>}
      {result && (
        <>
          <ol>
            {result.cards.map((card, i) => (
              <li key={i} className={i === active ? "on" : ""} style={{ "--i": i }}>
                <button onClick={() => play(i, i)}>
                  <span aria-hidden="true">{card.icon}</span>
                  <strong>{card.heading}</strong>
                  <small>{card.line}</small>
                </button>
              </li>
            ))}
          </ol>
          <button className="primary" onClick={() => (active < 0 ? play(0, result.cards.length - 1) : stop())}>
            {active < 0 ? "▶ Read along" : "⏸ Stop"}
          </button>
        </>
      )}
    </div>
  );
}
