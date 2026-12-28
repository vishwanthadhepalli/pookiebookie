import { useRef, useState } from "react";
import Account from "./Account.jsx";
import HowItWorks from "./HowItWorks.jsx";
import Icon from "./Icon.jsx";
import Peek from "./Peek.jsx";
import Sample from "./Sample.jsx";
import useBack from "./useBack.js";

const STEPS = [
  ["mark", "Mark", "Upload the book, select it and learn it with a tutor."],
  ["interact", "Learn", "Anu or Arjun explains only those lines, in the way you talk. Stop and ask anytime."],
  ["mic", "Say it back", "Explain it in your own words. See what you missed, go again and earn stars."],
];

// Why reading gets boring, and what helps.
const FIXES = [
  ["idea", "Hard to understand?", "Tap it and hear it in the way you talk."],
  ["play", "Not interesting?", "Turn it into a comic, video, reel or game."],
  ["mark", "Lost track?", "A lesson map shows where you are."],
];

const LANGUAGES = ["Tanglish", "Hinglish", "English", "Tamil", "Telugu", "Kannada", "Malayalam", "Marathi", "Bengali",
                   "Gujarati", "Punjabi", "Odia", "Hindi"];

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
  const [mode, setMode] = useState(""); // "", "signup" or "signin"
  const open = (next) => { setMode(next); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const demo = useRef(() => {});
  useBack(!!mode, () => leave(""));

  // Accounts need Firebase, which is only there when guests are offered too.
  const signUp = onGuest ? () => open("signup") : onStart;
  // Their own book needs an account: a page of its own for signing up or in. The language they
  // listened to is kept for when they arrive. Without accounts (local use) they go straight in.
  const [page, setPage] = useState(false);
  const ownBook = (language) => {
    localStorage.setItem("pick", language);
    if (!onGuest) return onStart();
    setPage(true);
    open("signup");
  };
  const leave = (next) => {
    if (next) return setMode(next);
    localStorage.removeItem("pick");
    setPage(false);
    setMode("");
  };
  const trySample = () => {
    demo.current();
    document.getElementById("sample").scrollIntoView({ behavior: "smooth" });
  };
  const buttons = (
    <>
      <div className="hero-buttons">
        <button className="primary" onClick={signUp}>{onGuest ? "Sign up" : action} <Icon name="next" /></button>
        {onGuest && <button onClick={() => open("signin")}>Sign in</button>}
        <button onClick={trySample}><Icon name="play" /> Try a sample</button>
      </div>
      {onGuest && <button className="link" onClick={onGuest}>Continue without sign-up</button>}
    </>
  );

  if (page && mode) return (
    <div className="landing">
      <section className="auth">
        <h2>{mode === "signin" ? "Welcome back" : "Add your own book"}</h2>
        <p>{mode === "signin" ? "Sign in to carry on with your books." : "Sign up free, and your books and progress are saved."}</p>
        <Join key={mode} mode={mode} onMode={leave} onGoogle={onStart} />
        <button className="link" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>
          {mode === "signin" ? "New here? Sign up" : "Already have an account? Sign in"}
        </button>
        {error && <p className="status" role="alert">{error}</p>}
      </section>
    </div>
  );

  return (
    <div className="landing">
      <section className="hero">
        <div>
          <h2>Make your reading better.</h2>
          <p className="resolve">My New Year resolution: actually finish my books.</p>
          <HowItWorks />
          <p>Reading gets boring for a reason. Here's what we do about each one.</p>
          <ul className="fixes">
            {FIXES.map(([icon, problem, fix]) => (
              <li key={problem}><span><Icon name={icon} /></span><div><strong>{problem}</strong>{fix}</div></li>
            ))}
          </ul>
          {mode ? <Join key={mode} mode={mode} onMode={setMode} onGoogle={onStart} /> : buttons}
          {error && <p className="status" role="alert">{error}</p>}
        </div>
        <Sample start={demo} onJoin={ownBook} joinLabel="Do this with your own book" />
      </section>

      <Peek />

      <section>
        <h3>Three steps till it sticks</h3>
        <ol className="steps">
          {STEPS.map(([icon, name, about], i) => (
            <li key={name}><span><Icon name={icon} /></span><strong>{i + 1}. {name}</strong><p>{about}</p></li>
          ))}
        </ol>
      </section>

      <section className="chips">
        <h3>Speaks the way you do</h3>
        <ul>{LANGUAGES.map((name) => <li key={name}>{name}</li>)}</ul>
      </section>

      <section className="last">
        <h3>Fall in love with your books</h3>
        <div className="hero-buttons">
          <button className="primary" onClick={signUp}>{onGuest ? "Sign up" : action} <Icon name="next" /></button>
        </div>
        <small>Anu and Arjun are AI and can get things wrong. Check important points with your book.</small>
      </section>
    </div>
  );
}
