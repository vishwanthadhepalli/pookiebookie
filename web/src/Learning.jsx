import { useEffect, useState } from "react";
import { api } from "./api.js";
import Bar, { count } from "./Bar.jsx";
import Icon from "./Icon.jsx";
import Waiting from "./Waiting.jsx";
import Workspace from "./Workspace.jsx";

export default function Learning({ learning, onBack, onChapter, onPlay, onScore }) {
  // Open on the chapter that is half done, if there is one.
  const [chapterId, setChapterId] = useState(() => learning.chapters.find((c) => {
    const done = Object.keys(c.done).length;
    return done > 0 && done < c.lessons.length;
  })?.id ?? null);
  const [bookLanguage, setBookLanguage] = useState("en-IN");
  const [languages, setLanguages] = useState({ "en-IN": "English" });
  const [status, setStatus] = useState("");
  const [uploading, setUploading] = useState(false);
  const chapter = learning.chapters.find((c) => c.id === chapterId) || learning.chapters.at(-1);

  useEffect(() => { api("/api/languages").then(setLanguages).catch(() => {}); }, []);

  const [over, setOver] = useState(false);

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
      const { chapters: added } = await api(`/api/learnings/${learning.id}/chapters?language=${bookLanguage}`,
        { method: "POST", headers: { "Content-Type": file.type }, body: file });
      added.forEach(onChapter);
      setChapterId(added[0].id);
      setStatus(added.length > 1 ? `That was a long one, so it's in ${added.length} parts. Start with Part 1.` : "");
    } catch (e) {
      setStatus(e.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className={chapter ? "workspace" : ""}>
      <div className="profile">
        <button className="back" onClick={onBack}><Icon name="back" /> My Learnings</button>
        <h2>{learning.title}</h2>
      </div>
      {!chapter && <Bar label="This Learning" {...count(learning.chapters)} />}

      <div className="add-chapter">
        <label className={"primary upload" + (uploading ? " busy" : "") + (over ? " over" : "")}
               onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
          {!uploading && !over && <Icon name="plus" />}
          {uploading ? "Working…" : over ? "Drop it here!" : "Add a chapter (PDF or photo)"}
          <input type="file" accept="application/pdf,image/jpeg,image/png" onChange={(e) => { upload(e.target.files[0]); e.target.value = ""; }} disabled={uploading} />
        </label>
        <label className="book-language">
          Book is in
          <select value={bookLanguage} onChange={(e) => setBookLanguage(e.target.value)}>
            {Object.entries(languages).filter(([code]) => !["hie-IN", "tae-IN"].includes(code)).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        </label>
      </div>
      {status && !uploading && <p className="status" role="status">{status}</p>}
      {uploading && <div className="upload-wait"><Waiting seconds={60} message={status} /></div>}

      {chapter ? (
        <>
          <nav>
            {learning.chapters.map((c) => (
              <button key={c.id} className={c.id === chapter.id ? "on" : ""} onClick={() => setChapterId(c.id)}>
                {c.title} · {Object.keys(c.done).length}/{c.lessons.length}
              </button>
            ))}
          </nav>
          <Workspace key={chapter.id} learningId={learning.id} chapter={chapter}
                     onPlay={(number) => onPlay(chapter.id, number)}
                     onScore={(number, score) => onScore(chapter.id, number, score)} />
        </>
      ) : (
        <p className="status">Add a chapter to see its path of levels.</p>
      )}
    </div>
  );
}
