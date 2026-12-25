import { useEffect, useState } from "react";
import { api } from "./api.js";
import Bar, { count } from "./Bar.jsx";
import LessonMap from "./LessonMap.jsx";

export default function Learning({ learning, onBack, onChapter, onPlay }) {
  const [chapterId, setChapterId] = useState(null);
  const [bookLanguage, setBookLanguage] = useState("en-IN");
  const [languages, setLanguages] = useState({ "en-IN": "English" });
  const [status, setStatus] = useState("");
  const [uploading, setUploading] = useState(false);
  const chapter = learning.chapters.find((c) => c.id === chapterId) || learning.chapters.at(-1);

  useEffect(() => { api("/api/languages").then(setLanguages).catch(() => {}); }, []);

  async function upload(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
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
        <button onClick={onBack}>← My Learnings</button>
      </div>
      <h2>{learning.title}</h2>
      <Bar label="This Learning" {...count(learning.chapters)} />

      <label className={"primary upload" + (uploading ? " busy" : "")}>
        {uploading ? "Working…" : "＋ Add a chapter (PDF or photo)"}
        <input type="file" accept="application/pdf,image/jpeg,image/png" onChange={upload} disabled={uploading} />
      </label>
      <label className="book-language">
        Book is in
        <select value={bookLanguage} onChange={(e) => setBookLanguage(e.target.value)}>
          {Object.entries(languages).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </select>
      </label>
      {status && <p className="status" role="status">{status}</p>}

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
          <LessonMap chapter={chapter} onPlay={(number) => onPlay(chapter.id, number)} />
        </>
      ) : (
        <p className="status">Add a chapter to see its path of levels.</p>
      )}
    </>
  );
}
