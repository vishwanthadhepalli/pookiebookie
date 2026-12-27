import { useEffect, useState } from "react";
import Account from "./Account.jsx";
import Friend, { NAMES } from "./Friend.jsx";
import Icon from "./Icon.jsx";
import Sample from "./Sample.jsx";

// Anu (1) and Arjun (0) chatting at the top of the page, so you see how a lesson feels.
const CHAT = [
  [0, "curious", "Anu, this chapter is so long. Where do I even start?"],
  [1, "happy", "Just mark the part you're stuck on. We'll take only that."],
  [0, "surprised", "Wait, you'll explain it in my language?"],
  [1, "happy", "Yes! Easy everyday words. Stop me anytime and ask."],
  [0, "cheer", "Nice. Then ask me something, I'm ready!"],
];

const STEPS = [
  ["book", "Add your chapter", "Upload a PDF or a photo of your book. You get a map of lessons to finish."],
  ["mark", "Mark what's hard", "SpotLearn: swipe or tap the lines on the real page. Every tool teaches only those."],
  ["interact", "Learn till it sticks", "Pick a tool, answer, explain it back, and go again on whatever you missed."],
];

const FEATURES = [
  ["interact", "LearnInteract", "Anu and Arjun talk you through it, light up the lines on your page, ask questions and teach missed ideas again."],
  ["myway", "Read my way", "The lines you marked, said the way you talk, next to the book's own words."],
  ["cards", "Cards", "Quick picture notes of the part you marked."],
  ["comic", "Comic", "The idea as a short comic between the two friends."],
  ["video", "Video", "Watch the two of them explain it, with a diagram."],
  ["reel", "ReelLearn", "A narrated reel with the key ideas, an example and a recap."],
  ["mic", "Ask and teach back", "Ask a doubt by voice. Or explain a lesson to Anu and earn stars."],
  ["paper", "Pen & Paper", "Get a written question, answer it on paper, upload a photo and see which points you got."],
  ["play", "Lesson games", "A game made for each lesson, where playing it means using the idea."],
  ["star", "Your progress", "Stars, XP, streaks and badges, saved to your account."],
];

const CYCLE = ["Learn", "Assess", "Relearn", "Improve", "Assess again", "Confident"];
const LANGUAGES = ["Tamil", "Hindi", "Telugu", "Kannada", "Malayalam", "Bengali", "Marathi", "Gujarati", "Punjabi", "Odia", "English"];

// Sign up or sign in: first pick Google or email.
function Join({ mode, onMode, onGoogle }) {
  const [email, setEmail] = useState(false);
  const signingIn = mode === "signin";
  const word = signingIn ? "Sign in" : "Sign up";
  return (
    <div className="join">
      {!email && (
        <>
          <button className="primary" onClick={onGoogle}>{word} with Google</button>
          <button onClick={() => setEmail(true)}>{word} with email and password</button>
        </>
      )}
      {email && (
        <>
          <Account key={mode} signingIn={signingIn} onSwitch={() => onMode(signingIn ? "signup" : "signin")} />
          <button className="link" onClick={() => setEmail(false)}>Use Google instead</button>
        </>
      )}
      <button className="link" onClick={() => onMode("")}>Back</button>
    </div>
  );
}

export default function Landing({ action, onStart, onGuest, error }) {
  const [at, setAt] = useState(0);
  const [mode, setMode] = useState(""); // "", "signup" or "signin"
  const open = (next) => { setMode(next); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const [speaker, mood] = CHAT[at];

  useEffect(() => {
    const timer = setTimeout(() => setAt((at + 1) % CHAT.length), 3200);
    return () => clearTimeout(timer);
  }, [at]);

  // Accounts need Firebase, which is only there when guests are offered too.
  const start = onGuest ? (
    <>
      <button className="primary" onClick={() => open("signup")}>Sign up <Icon name="next" /></button>
      <button onClick={() => open("signin")}>Sign in</button>
    </>
  ) : <button className="primary" onClick={onStart}>{action} <Icon name="next" /></button>;
  const sample = <button onClick={() => document.getElementById("sample").scrollIntoView({ behavior: "smooth" })}>Try a sample</button>;
  const guest = onGuest && <button className="link" onClick={onGuest}>Continue without sign-up</button>;

  return (
    <div className="landing">
      <section className="hero">
        <div>
          <h2>Stuck on a chapter? Talk it out.</h2>
          <p>Upload your textbook chapter, mark the hard part, and two friends teach it to you in your own language.</p>
          {mode ? <Join key={mode} mode={mode} onMode={setMode} onGoogle={onStart} /> : (
            <>
              <div className="hero-buttons">{start}{sample}</div>
              {guest}
            </>
          )}
          {error && <p className="status" role="alert">{error}</p>}
        </div>
        <div className="hero-stage">
          <div className="hero-cast">
            {[0, 1].map((who) => (
              <figure key={who} className={who === speaker ? "on" : ""}>
                <Friend who={who} mood={who === speaker || mood === "cheer" ? mood : "listening"} talking={who === speaker} />
                <figcaption>{NAMES[who]}</figcaption>
              </figure>
            ))}
          </div>
          <p key={at} className={"hero-line side" + speaker}><b>{NAMES[speaker]}</b>{CHAT[at][2]}</p>
        </div>
      </section>

      <Sample />

      <section>
        <h3>How it works</h3>
        <ol className="steps">
          {STEPS.map(([icon, name, about], i) => (
            <li key={name}><span><Icon name={icon} /></span><strong>{i + 1}. {name}</strong><p>{about}</p></li>
          ))}
        </ol>
      </section>

      <section>
        <h3>What you get</h3>
        <ul className="features">
          {FEATURES.map(([icon, name, about]) => (
            <li key={name}><span><Icon name={icon} /></span><div><strong>{name}</strong><p>{about}</p></div></li>
          ))}
        </ul>
      </section>

      <section className="meet">
        <h3>Meet your study friends</h3>
        <div className="pair">
          <article>
            <Friend who={1} mood="happy" />
            <strong>Anu</strong>
            <p>Explains things simply, with real-life examples. Never makes you feel silly for asking.</p>
          </article>
          <article>
            <Friend who={0} mood="happy" />
            <strong>Arjun</strong>
            <p>Asks the questions you were too shy to ask, and guesses along with you.</p>
          </article>
        </div>
      </section>

      <section className="cycle">
        <h3>It doesn't stop at "I read it"</h3>
        <ol>{CYCLE.map((name) => <li key={name}>{name}</li>)}</ol>
      </section>

      <section className="speaks">
        <h3>Speaks the way you do</h3>
        <ul>{LANGUAGES.map((name) => <li key={name}>{name}</li>)}</ul>
      </section>

      <section className="last">
        <h3>Fall in love with your books</h3>
        <div className="hero-buttons">{start}{sample}</div>
        {guest}
        <small>Anu and Arjun are AI and can get things wrong. Check important points with your book.</small>
      </section>
    </div>
  );
}
