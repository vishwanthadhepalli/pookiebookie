import { useEffect, useState } from "react";
import { api, saveLanguage } from "./api.js";
import Friend from "./Friend.jsx";
import Icon from "./Icon.jsx";
import useVoice from "./useVoice.js";

const FIRST = ["tae-IN", "hie-IN", "en-IN"]; // the rest follow in the server's order

// A new student's first screen: Anu asks which language to teach in. Kept in their profile.
export default function Welcome({ name, onDone }) {
  const [languages, setLanguages] = useState({});
  const [samples, setSamples] = useState({});
  const [picked, setPicked] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const voice = useVoice(picked || "en-IN", () => {}); // without sound, the sample line can still be read

  useEffect(() => {
    api("/api/languages").then(setLanguages).catch((e) => setError(e.message));
    api("/api/samples").then(setSamples).catch(() => {});
  }, []);
  // Each tap on a language lets them hear how Anu sounds in it.
  useEffect(() => {
    if (picked && samples[picked]) voice.play([{ text: samples[picked], voice: 1 }]);
    return () => voice.stop();
  }, [picked]);

  const codes = [...FIRST.filter((c) => c in languages), ...Object.keys(languages).filter((c) => !FIRST.includes(c))];

  async function go() {
    setSaving(true);
    setError("");
    try {
      await saveLanguage(picked);
      onDone(picked);
    } catch (e) {
      setError(e.message);
      setSaving(false);
    }
  }

  return (
    <div className="welcome" role="dialog" aria-label="Choose your language">
      <div className="welcome-in">
        <Friend who={1} mood={picked ? "cheer" : "happy"} talking={voice.active >= 0} level={voice.level} />
        <h1>Hi{name ? ` ${name.split(" ")[0]}` : ""}, I'm Anu!</h1>
        <p>Which language should we teach you in? Tap one to hear me.</p>
        <div className="welcome-list">
          {codes.map((code) => (
            <button key={code} className={picked === code ? "on" : ""} aria-pressed={picked === code}
                    onClick={() => { voice.unlock(); setPicked(code); }}>
              <strong>{languages[code]}</strong>
              <small>{samples[code]}</small>
            </button>
          ))}
        </div>
        {error && <p className="status" role="alert">{error}</p>}
        <button className="primary" disabled={!picked || saving} onClick={go}>
          {saving ? "Saving…" : picked ? `Learn in ${languages[picked]}` : "Pick a language"} <Icon name="next" />
        </button>
      </div>
    </div>
  );
}
