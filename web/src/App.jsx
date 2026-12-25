import { useEffect, useState } from "react";
import { api } from "./api.js";
import Game from "./Game.jsx";
import LessonMap from "./LessonMap.jsx";
import { doneIn, load, save } from "./progress.js";

function Bar({ label, done, total }) {
  const percent = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="bar">
      <span>{label}</span>
      <span>{done}/{total} · {percent}%</span>
      <progress max={total || 1} value={done} aria-label={label} />
    </div>
  );
}

export default function App() {
  const [chapters, setChapters] = useState(null);
  const [chapterId, setChapterId] = useState(localStorage.getItem("chapter"));
  const [lesson, setLesson] = useState(null);
  const [progress, setProgress] = useState(load);
  const [status, setStatus] = useState("");
  const [uploading, setUploading] = useState(false);
  const [bookLanguage, setBookLanguage] = useState("en-IN");
  const [languages, setLanguages] = useState({ "en-IN": "English" });

  useEffect(() => {
    api("/api/languages").then(setLanguages).catch(() => {});
    api("/api/chapters").then(setChapters).catch((e) => { setChapters([]); setStatus(e.message); });
  }, []);

  const chapter = chapters?.find((c) => c.id === chapterId) || chapters?.at(-1);

  function choose(id) {
    setChapterId(id);
    localStorage.setItem("chapter", id);
  }

  async function upload(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    setStatus("Reading your pages and drawing the map… this can take a minute.");
    try {
      const added = await api(`/api/chapters?language=${bookLanguage}`, { method: "POST", headers: { "Content-Type": file.type }, body: file });
      setChapters((list) => [...(list || []), added]);
      choose(added.id);
      setStatus("");
    } catch (e) {
      setStatus(e.message);
    } finally {
      setUploading(false);
    }
  }

  function finish(key) {
    setProgress((old) => {
      const next = { ...old, [key]: true };
      save(next);
      return next;
    });
  }

  if (chapter && lesson !== null) {
    return <Game chapter={chapter} number={lesson} done={!!progress[`${chapter.id}:${lesson}`]}
                 onDone={() => finish(`${chapter.id}:${lesson}`)} onBack={() => setLesson(null)} />;
  }

  const all = chapters || [];
  return (
    <main>
      <header>
        <h1>PookieBookie</h1>
        <p>Fall in love with your books</p>
      </header>

      <label className={"upload" + (uploading ? " busy" : "")}>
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
          <Bar label="Your book" done={all.reduce((n, c) => n + doneIn(c, progress), 0)}
               total={all.reduce((n, c) => n + c.lessons.length, 0)} />
          {all.length > 1 && (
            <nav>
              {all.map((c) => (
                <button key={c.id} className={c.id === chapter.id ? "on" : ""} onClick={() => choose(c.id)}>
                  {c.title} · {doneIn(c, progress)}/{c.lessons.length}
                </button>
              ))}
            </nav>
          )}
          <h2>{chapter.title}</h2>
          <Bar label="This chapter" done={doneIn(chapter, progress)} total={chapter.lessons.length} />
          <LessonMap chapter={chapter} progress={progress} onPlay={setLesson} />
        </>
      ) : (
        chapters && <p className="status">Add a chapter to see its map.</p>
      )}
    </main>
  );
}
