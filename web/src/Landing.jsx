import { useRef, useState } from "react";
import Account from "./Account.jsx";
import Icon from "./Icon.jsx";
import Sample from "./Sample.jsx";
import useBack from "./useBack.js";

const STEPS = [
  ["mark", "Mark", "Upload your chapter, then tap the parts you don't understand on the real page."],
  ["interact", "Learn", "Anu or Arjun explains only those lines, in the way you talk. Stop and ask anytime."],
  ["mic", "Say it back", "Explain it in your own words. See what you missed, go again and earn stars."],
];

const TOOLS = ["LearnInteract", "Read my way", "Cards", "Comic", "Video", "ReelLearn", "Pen & Paper", "Lesson games"];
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
  useBack(!!mode, () => setMode(""));

  // Accounts need Firebase, which is only there when guests are offered too.
  const signUp = onGuest ? () => open("signup") : onStart;
  const joinLabel = onGuest ? "Do this with your own book" : action;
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

  return (
    <div className="landing">
      <section className="hero">
        <div>
          <h2>Which part is hard?</h2>
          <p>Mark it in your textbook. Your tutor explains just that, the way you talk.</p>
          {mode ? <Join key={mode} mode={mode} onMode={setMode} onGoogle={onStart} /> : buttons}
          {error && <p className="status" role="alert">{error}</p>}
        </div>
        <Sample start={demo} onJoin={signUp} joinLabel={joinLabel} />
      </section>

      <section>
        <h3>Three steps till it sticks</h3>
        <ol className="steps">
          {STEPS.map(([icon, name, about], i) => (
            <li key={name}><span><Icon name={icon} /></span><strong>{i + 1}. {name}</strong><p>{about}</p></li>
          ))}
        </ol>
      </section>

      <section className="chips">
        <h3>Learn it your way</h3>
        <ul>{TOOLS.map((name) => <li key={name}>{name}</li>)}</ul>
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
