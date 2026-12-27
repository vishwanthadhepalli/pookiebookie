import { useEffect, useState } from "react";
import { api, post, saveLanguage } from "./api.js";
import Icon from "./Icon.jsx";

const USAGE = { chapters: "Chapters added", games: "New games", explanations: "Explanations", readings: "Spoken lines" };

// The student's own page: their name, email and language, and what they've used today.
export default function Profile({ user, profile, plan, onSaved, onBack, onSignOut }) {
  // An account signs in with its email, so that one can't be edited here.
  const account = !user.guest && !user.local && !!user.email;
  const [name, setName] = useState(profile.name || "");
  const [email, setEmail] = useState(account ? user.email : profile.email || "");
  const [language, setLanguage] = useState(profile.language || "en-IN");
  const [languages, setLanguages] = useState({});
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { api("/api/languages").then(setLanguages).catch(() => {}); }, []);

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setNote("");
    try {
      const changes = { name: name.trim(), email: email.trim() };
      await post("/api/me", changes, "PUT");
      if (language !== profile.language) await saveLanguage(language);
      onSaved({ ...changes, language });
      setNote("Saved.");
    } catch (e) {
      setNote(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="me">
      <div className="me-top">
        <button className="back" onClick={onBack}><Icon name="back" /> My Learnings</button>
        <h2>My profile</h2>
      </div>

      <form className="me-card" onSubmit={save}>
        <span className="avatar" aria-hidden="true">{(name.trim() || "?")[0]}</span>
        <label>Name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" placeholder="Your name" />
        </label>
        <label>Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} readOnly={account}
                 maxLength={200} autoComplete="email" placeholder="you@example.com" />
          <small>{account ? "You sign in with this email, so it can't be changed here."
                          : "Saved on your profile only. It doesn't create an account."}</small>
        </label>
        <label>Teach me in
          <select value={language} onChange={(e) => setLanguage(e.target.value)}>
            {Object.entries(languages).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select>
        </label>
        <button className="primary" disabled={busy}>Save</button>
        {note && <p className="status" role="status">{note}</p>}
      </form>

      <div className="me-card">
        <strong>Used today · {plan.name === "guest" ? "Guest" : "Free"} plan</strong>
        {Object.entries(USAGE).map(([key, label]) => (
          <div key={key} className="me-use">
            <span>{label}</span><b>{Math.min(plan.used[key], plan.limits[key])} / {plan.limits[key]}</b>
            <progress max={plan.limits[key]} value={plan.used[key]} aria-label={label} />
          </div>
        ))}
      </div>

      {!user.local && <button onClick={onSignOut}>Sign out</button>}
    </div>
  );
}
