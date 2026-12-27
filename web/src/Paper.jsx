import { useEffect, useState } from "react";
import { api, post, send } from "./api.js";
import Icon from "./Icon.jsx";
import LanguagePick from "./LanguagePick.jsx";
import Replay from "./Replay.jsx";
import Waiting from "./Waiting.jsx";

const MAX_SIDE = 2200; // phone photos are huge; this is plenty for handwriting

// Turn the photo upright and shrink it before sending.
async function smaller(file) {
  if (!file.type.startsWith("image/")) return file;
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((done) => canvas.toBlob(done, "image/jpeg", 0.85));
}

// A new language means a new question.
export default function Paper(props) {
  const [language, setLanguage] = useState(localStorage.getItem("lang") || "ta-IN");
  return <Sheet key={language} {...props} language={language} onLanguage={setLanguage} />;
}

// A written question on the marked part. The book is covered until the answer is checked;
// after that, the lines behind each missed point are lit.
function Sheet({ learningId, chapterId, blocks, active, onBook, language, onLanguage }) {
  const [written, setWritten] = useState("en-IN");
  const [languages, setLanguages] = useState({});
  const [paper, setPaper] = useState(null);
  const [result, setResult] = useState(null);
  const [shown, setShown] = useState(""); // a preview of the photo
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const base = `/api/learnings/${learningId}/chapters/${chapterId}`;

  function ask() {
    setPaper(null);
    setResult(null);
    setShown("");
    setError("");
    setBusy("Thinking of a question…");
    post(`${base}/paper/question?language=${language}&blocks=${blocks.join()}`, {})
      .then(setPaper).catch((e) => setError(e.message)).finally(() => setBusy(""));
  }

  useEffect(() => {
    fetch("/api/languages").then((r) => r.json()).then(setLanguages).catch(() => {});
    ask();
  }, []);

  useEffect(() => () => URL.revokeObjectURL(shown), [shown]);

  useEffect(() => {
    if (!active) return;
    if (!paper) return onBook(null);
    if (!result) return onBook({ now: [], cover: true });
    const missed = new Set(result.points.filter((p) => !p.got).map((p) => p.block));
    api(`${base}/blocks`).then((all) => onBook({ now: all.filter((b) => missed.has(b.id)) })).catch(() => onBook(null));
  }, [active, paper, result]);
  useEffect(() => { if (!active) onBook(null); }, [active]);
  useEffect(() => () => onBook(null), []);

  async function upload(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    setResult(null);
    setShown(file.type.startsWith("image/") ? URL.createObjectURL(file) : "");
    setBusy("Reading your handwriting…");
    try {
      setResult(await send(`${base}/paper/${paper.id}/answer?written=${written}`, await smaller(file)));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="paper">
      <LanguagePick label="Ask me in" value={language} onChange={onLanguage} disabled={!!busy} />
      {paper && (
        <div className="task">
          <small>{paper.marks} marks · write it on paper</small>
          <p><strong>{paper.question}</strong></p>
        </div>
      )}
      {error && <p className="status" role="alert">{error}</p>}
      {busy && <div className="along-wait"><Waiting seconds={15} message={busy} /></div>}
      {shown && <img className="photo" src={shown} alt="Your answer" />}
      {paper && !busy && !result && (
        <>
          <label className="written">I wrote in
            <select value={written} onChange={(e) => setWritten(e.target.value)}>
              {Object.entries(languages).filter(([code]) => !["hie-IN", "tae-IN"].includes(code)).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
            </select>
          </label>
          <label className="upload">
            <Icon name="camera" /> {shown ? "Take another photo" : "Upload a photo of your answer"}
            <input type="file" accept="image/jpeg,image/png,application/pdf" onChange={upload} />
          </label>
        </>
      )}
      {result && (
        <>
          <h3 className="score">{result.score} / {result.of}</h3>
          <ul className="points">
            {result.points.map((p, i) => (
              <li key={i}>
                <span className={p.got ? "yes" : "no"}><Icon name={p.got ? "check" : "close"} /></span>
                <div><strong>{p.point}</strong><small>{p.why}</small></div>
              </li>
            ))}
          </ul>
          <p className="msg who1">{result.feedback}</p>
          <details>
            <summary>What I read from your paper</summary>
            <p>{result.read}</p>
          </details>
          <small>AI marking can be wrong. If it misread you, take a clearer photo.</small>
          <Replay onClick={() => { setResult(null); setShown(""); }}>Try this one again</Replay>
          <button className="primary" onClick={ask}>Next question <Icon name="next" /></button>
        </>
      )}
      {!paper && !busy && <button className="primary" onClick={ask}>Ask me a question</button>}
    </div>
  );
}
