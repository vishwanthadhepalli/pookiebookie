import { useEffect, useState } from "react";
import { api } from "./api.js";
import Bar, { count } from "./Bar.jsx";
import BookPart from "./BookPart.jsx";
import Icon from "./Icon.jsx";
import LessonMap from "./LessonMap.jsx";
import Play from "./Play.jsx";
import Reel from "./Reel.jsx";
import Waiting from "./Waiting.jsx";

export default function Learning({ learning, onBack, onChapter, onPlay, onScore }) {
  const [chapterId, setChapterId] = useState(null);
  const [bookLanguage, setBookLanguage] = useState("en-IN");
  const [languages, setLanguages] = useState({ "en-IN": "English" });
  const [status, setStatus] = useState("");
  const [uploading, setUploading] = useState(false);
  const chapter = learning.chapters.find((c) => c.id === chapterId) || learning.chapters.at(-1);

  useEffect(() => { api("/api/languages").then(setLanguages).catch(() => {}); }, []);

  const [over, setOver] = useState(false);
  const [reading, setReading] = useState(false);
  const [reel, setReel] = useState(false);
  const [playing, setPlaying] = useState(false);

  function drop(event) {
    event.preventDefault();
    setOver(false);
    if (!uploading) upload(event.dataTransfer.files[0]);
  }

  async function upload(file) {
    if (!file) return;
    if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) return setStatus("Use a PDF, JPG or PNG.");
    setUploading(true);
    setStatus("Reading your pages and drawing the path… this can take a minute.");
    try {
      const added = await api(`/api/learnings/${learning.id}/chapters?language=${bookLanguage}`,
        { method: "POST", headers: { "Content-Type": file.type }, body: file });
      onChapter(added);
      setChapterId(added.id);
      setStatus("");
    } catch (e) {
      setStatus(e.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <>
      <div className="profile">
        <button className="back" onClick={onBack}><Icon name="back" /> My Learnings</button>
      </div>
      <h2>{learning.title}</h2>
      <Bar label="This Learning" {...count(learning.chapters)} />

      <label className={"primary upload" + (uploading ? " busy" : "") + (over ? " over" : "")}
             onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
        {!uploading && !over && <Icon name="plus" />}
        {uploading ? "Working…" : over ? "Drop it here!" : "Add a chapter (PDF or photo)"}
        <input type="file" accept="application/pdf,image/jpeg,image/png" onChange={(e) => { upload(e.target.files[0]); e.target.value = ""; }} disabled={uploading} />
      </label>
      <label className="book-language">
        Book is in
        <select value={bookLanguage} onChange={(e) => setBookLanguage(e.target.value)}>
          {Object.entries(languages).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </select>
      </label>
      {status && !uploading && <p className="status" role="status">{status}</p>}
      {uploading && <div className="upload-wait"><Waiting message={status} /></div>}

      {chapter ? (
        <>
          <nav>
            {learning.chapters.map((c) => (
              <button key={c.id} className={c.id === chapter.id ? "on" : ""} onClick={() => setChapterId(c.id)}>
                {c.title} · {Object.keys(c.done).length}/{c.lessons.length}
              </button>
            ))}
          </nav>
          <Bar label={chapter.title} {...count([chapter])} />
          <button className="primary play-chapter" onClick={() => setPlaying(true)}>
            <Icon name="play" /> Play chapter
          </button>
          {playing && <Play learningId={learning.id} chapterId={chapter.id} onClose={() => setPlaying(false)} />}
          <div className="tiles">
            <button className="tile reel-button" onClick={() => setReel(true)}>
              <Icon name="reel" /><strong>ReelLearn</strong><small>The whole chapter as a reel</small>
            </button>
            <button className="tile read" onClick={() => setReading(true)}>
              <Icon name="book" /><strong>SpotLearn</strong><small>Highlight what's hard</small>
            </button>
          </div>
          {reel && <Reel learningId={learning.id} chapterId={chapter.id} onClose={() => setReel(false)} />}
          {reading && <BookPart learningId={learning.id} chapterId={chapter.id} onClose={() => setReading(false)} />}
          <LessonMap learningId={learning.id} chapter={chapter} onPlay={(number) => onPlay(chapter.id, number)}
                     onScore={(number, score) => onScore(chapter.id, number, score)} />
        </>
      ) : (
        <p className="status">Add a chapter to see its path of levels.</p>
      )}
    </>
  );
}
