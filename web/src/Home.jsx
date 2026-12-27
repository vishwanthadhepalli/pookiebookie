import { useState } from "react";
import { post } from "./api.js";
import Account from "./Account.jsx";
import { checkVerified, resendVerification, signIn } from "./auth.js";
import Bar, { count } from "./Bar.jsx";
import Icon from "./Icon.jsx";
import Profile from "./Profile.jsx";
import useBack from "./useBack.js";
import { starsOf } from "./Stars.jsx";
import Week from "./Week.jsx";

const RANKS = [[0, "sprout", "Sprout"], [50, "reader", "Reader"], [150, "explorer", "Explorer"], [300, "scholar", "Scholar"], [600, "master", "Master"]];

// Everything here is counted from real progress; nothing is stored separately.
function tally(learnings) {
  const chapters = learnings.flatMap((l) => l.chapters);
  const explained = chapters.flatMap((c) => Object.values(c.explained || {}));
  const stars = chapters.reduce((sum, c) => sum + c.lessons.reduce((n, _, i) => n + starsOf(c, i), 0), 0);
  const { done, total } = count(chapters);
  const taught = explained.filter((n) => n > 0).length;
  const finished = chapters.filter((c) => c.lessons.length && Object.keys(c.done).length >= c.lessons.length).length;
  const points = done * 10 + explained.reduce((sum, n) => sum + n, 0) * 10;
  return { chapters: chapters.length, done, total, stars, taught, finished, points };
}

const BADGES = [
  ["first", "First chapter", (t) => t.chapters >= 1],
  ["interact", "First level", (t) => t.done >= 1],
  ["mic", "Teacher", (t) => t.taught >= 1],
  ["star", "10 stars", (t) => t.stars >= 10],
  ["badge", "Chapter champ", (t) => t.finished >= 1],
];

export default function Home({ user, profile, plan, learnings, activity, onProfile, onOpen, onCreated, onSignOut }) {
  const [mine, setMine] = useState(false); // the settings page
  useBack(mine, () => setMine(false));
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [joining, setJoining] = useState(false); // a guest opening the email form
  const [note, setNote] = useState("");
  const all = tally(learnings);
  const rank = RANKS.findLastIndex(([need]) => all.points >= need);
  const [floor, icon, name] = RANKS[rank];
  const ahead = RANKS[rank + 1];
  const resume = learnings.find((l) => l.chapters.some((c) => Object.keys(c.done).length < c.lessons.length));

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

  const known = profile.name || user.name;
  // A guest can't sign back in, so leaving loses the work.
  const leave = () => (!user.guest || window.confirm("Sign out? A guest can't sign back in, so this work will be lost. Create an account first to keep it.")) && onSignOut();

  if (mine) return <Profile user={user} profile={profile} plan={plan} onSaved={onProfile} onBack={() => setMine(false)} onSignOut={leave} />;

  return (
    <div className="dash">
      <div className="profile wide">
        <button className="who" onClick={() => setMine(true)} aria-label="Open settings">
          <span className="avatar" aria-hidden="true">{known[0]}</span>
          <span>
            <strong>Hi {known.split(" ")[0]}</strong>
            <small>{user.email || profile.email || (user.guest ? "Guest: sign in to keep your work and get more" : "Guest on this device")}</small>
          </span>
        </button>
        <button className="gear" onClick={() => setMine(true)}><Icon name="settings" /> Settings</button>
        {user.guest && <button onClick={() => signIn().catch((e) => setError(e.message))}>Sign in with Google</button>}
        {user.guest && <button onClick={() => setJoining(!joining)}>Create account</button>}
        {!user.local && <button onClick={leave}>Sign out</button>}
      </div>
      {user.guest && joining && <div className="wide"><Account /></div>}
      {user.unverified && (
        <div className="wide verify">
          <p>We sent a link to <b>{user.email}</b>. Verify it to get full daily limits.</p>
          <button onClick={() => checkVerified().then((ok) => ok || setNote("Not verified yet. Check your spam folder too."))
                                  .catch(() => setNote("Couldn't check. Try again."))}>I've verified</button>
          <button onClick={() => resendVerification().then(() => setNote("Sent again."))
                                  .catch(() => setNote("Wait a minute before sending again."))}>Send again</button>
          {note && <small role="status">{note}</small>}
        </div>
      )}

      <section>
        <div className="rank">
          <span className="rank-icon" aria-hidden="true"><Icon name={icon} /></span>
          <div>
            <small>Your rank</small>
            <strong>{name}</strong>
          </div>
          <b>{all.points} XP</b>
          <progress max={ahead ? ahead[0] - floor : 1} value={ahead ? all.points - floor : 1} aria-label="Rank progress" />
          <small className="to-go">{ahead ? `${ahead[0] - all.points} XP to ${ahead[2]}` : "Top rank reached!"}</small>
        </div>

        <ul className="stats">
          <li className="green"><span><Icon name="check" /></span><strong>{all.done}</strong><small>Levels done</small></li>
          <li className="gold"><span><Icon name="star" /></span><strong>{all.stars}</strong><small>Stars</small></li>
          <li className="blue"><span><Icon name="book" /></span><strong>{all.chapters}</strong><small>Chapters</small></li>
        </ul>

        <Week activity={activity} />

        <h2>Badges</h2>
        <ul className="badges">
          {BADGES.map(([icon, label, earned]) => (
            <li key={label} className={earned(all) ? "on" : ""}>
              <span><Icon name={icon} /></span>
              <small>{label}</small>
              <span className="sr">{earned(all) ? "earned" : "locked"}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        {resume && <button className="primary resume" onClick={() => onOpen(resume.id)}><Icon name="play" /> Continue {resume.title}</button>}
        {all.total > 0 && <div className="panel-card"><Bar label="All your learning" done={all.done} total={all.total} /></div>}

        <h2>My Learnings</h2>
        {!learnings.length && <p className="status">Start with a book or subject, like “Maths 10”.</p>}
        {learnings.map((l) => {
          const { done, total } = count(l.chapters);
          const percent = total ? Math.round((done / total) * 100) : 0;
          return (
            <button key={l.id} className="card" onClick={() => onOpen(l.id)}>
              <span className="ring" style={{ "--p": percent }}><i>{percent}%</i></span>
              <span>
                <strong>{l.title}</strong>
                <small>{l.chapters.length} {l.chapters.length === 1 ? "chapter" : "chapters"} · {done}/{total} levels</small>
              </span>
              <Icon name="next" />
            </button>
          );
        })}

        <form className="new" onSubmit={create}>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80}
                 placeholder="New Learning name" aria-label="New Learning name" />
          <button disabled={busy || !title.trim()}><Icon name="plus" /> Create</button>
        </form>
        {error && <p className="status" role="alert">{error}</p>}
      </section>
    </div>
  );
}
