import { useEffect, useRef, useState } from "react";
import { api, post } from "./api.js";
import Icon from "./Icon.jsx";

export default function Explain({ question }) {
  const [languages, setLanguages] = useState({});
  const [language, setLanguage] = useState(localStorage.getItem("lang") || "ta-IN");
  const [said, setSaid] = useState("");
  const [busy, setBusy] = useState(false);
  const audio = useRef(null);
  const current = useRef("");
  current.current = question + language;

  useEffect(() => { api("/api/languages").then(setLanguages).catch(() => {}); }, []);
  // Stop talking when the question, language or screen changes.
  useEffect(() => { setSaid(""); return () => audio.current?.pause(); }, [question, language]);

  async function explain() {
    const asked = current.current;
    setBusy(true);
    setSaid("Thinking…");
    try {
      const data = await post("/api/explain", { text: question, language });
      if (asked !== current.current) return;
      setSaid(data.text);
      audio.current = new Audio("data:audio/mpeg;base64," + data.audio);
      await audio.current.play();
    } catch (e) {
      setSaid("Couldn't explain: " + e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="voice">
        <select aria-label="Language" value={language}
                onChange={(e) => {
                  localStorage.setItem("lang", e.target.value);
                  setLanguage(e.target.value);
                  post("/api/me", { language: e.target.value }, "PUT").catch(() => {});
                }}>
          {Object.entries(languages).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </select>
        <button onClick={explain} disabled={busy}><Icon name="sound" /> Explain</button>
      </div>
      {said && <p className="said" aria-live="polite">{said}</p>}
    </>
  );
}
