import { useState } from "react";
import { post } from "./api.js";
import Bar, { count } from "./Bar.jsx";

export default function Home({ user, learnings, onOpen, onCreated, onSignOut }) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const all = count(learnings.flatMap((l) => l.chapters));

  async function create(event) {
    event.preventDefault();
    setBusy(true);
    try {
      onCreated(await post("/api/learnings", { title: title.trim() }));
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <>
      <div className="profile">
        <div>
          <strong>Hi {user.name.split(" ")[0]}</strong>
          <small>{user.email || "Guest on this device"}</small>
        </div>
        {!user.local && <button onClick={onSignOut}>Sign out</button>}
      </div>
      <Bar label="All your learning" {...all} />

      <h2>My Learnings</h2>
      {!learnings.length && <p className="status">Start with a book or subject, like “Maths 10”.</p>}
      {learnings.map((l) => (
        <button key={l.id} className="card" onClick={() => onOpen(l.id)}>
          <Bar label={`📘 ${l.title}`} {...count(l.chapters)} />
        </button>
      ))}

      <form className="new" onSubmit={create}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80}
               placeholder="New Learning name" aria-label="New Learning name" />
        <button disabled={busy || !title.trim()}>＋ Create</button>
      </form>
      {error && <p className="status" role="alert">{error}</p>}
    </>
  );
}
