import { useEffect, useRef, useState } from "react";
import Friend, { NAMES } from "./Friend.jsx";
import Icon from "./Icon.jsx";
import words from "./peek.json";
import sample from "./sample.json";
import { GROUPS } from "./tools.js";

// A small example of what each tool gives you, all on the same lesson. Drawn here by hand,
// so trying them costs nothing.
const ABOUT = {
  interact: "Your tutor explains, hides it, and you say it back.",
  myway: "The book's words, the way you talk.",
  mindmap: "A map of the idea: how the ideas connect, then test your memory.",
  comic: "The idea as a short comic between two friends.",
  video: "A moving scene, explained line by line.",
  reel: "Swipeable slides: key idea, example and recap.",
  cards: "Quick picture notes of what you tapped.",
  answer: "What to write in the exam: should, good and best, with keywords.",
  paper: "Write on paper, upload a photo, see your points.",
};

// A student looking up at a tower. `show` adds one thing at a time.
function Tower({ show = 3, still = false }) {
  return (
    <svg className="peek-art" viewBox="0 0 320 130" aria-hidden="true">
      <path d="M20 115 H300" stroke="#12262b" strokeWidth="3" />
      <path d="M248 115 L256 22 H274 L282 115 Z" fill="#0f5e63" />
      <circle cx="45" cy="73" r="9" fill="#12262b" />
      <path d="M45 82 V100 M45 100 L37 114 M45 100 L53 114" stroke="#12262b" strokeWidth="3" fill="none" />
      {show >= 1 && <path className={still ? "" : "draw"} pathLength="1" d="M52 72 L265 22" stroke="#4285f4" strokeWidth="3" fill="none" />}
      {show >= 2 && <path d="M52 72 H252" stroke="#566a6f" strokeWidth="2" strokeDasharray="3 5" />}
      {show >= 3 && <path className={still ? "" : "draw"} pathLength="1" d="M100 72 A48 48 0 0 0 98.7 61" fill="none" stroke="#0f5e63" strokeWidth="4" />}
      {show >= 1 && <text x="128" y="34">line of sight</text>}
      {show >= 3 && <text x="108" y="66">angle of elevation</text>}
    </svg>
  );
}

function Says({ who, text, mood = "happy", talking }) {
  return (
    <div className={"peek-says side" + who}>
      <Friend who={who} mood={mood} talking={talking} />
      <p><b>{NAMES[who]}</b>{text}</p>
    </div>
  );
}

const SCENES = ["You look up at the top of a tower.", "This straight line is your line of sight.",
                "This flat line is at your eye level.", "The angle between them is the angle of elevation."];
const SLIDES = [
  ["Key idea", "Look up: the angle from your eye level is the angle of elevation."],
  ["Example", "10 m from a tree, looking up at 45°: the top is 10 m above your eyes."],
  ["Recap", "Look up, elevation. Look down, depression."],
];

// Each example plays in steps; `at` counts up while it is on screen.
function Demo({ tool, t }) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setAt((n) => n + 1), 2400);
    return () => clearInterval(timer);
  }, []);

  if (tool === "comic") return (
    <div className="peek-comic">
      <div className="panel"><Says who={0} mood="curious" text={t("Which angle is it when I look up?")} /><Tower show={1} still /></div>
      {at >= 1 && <div className="panel"><Says who={1} text={t("Elevation! You're raising your eyes.")} /><Tower still /></div>}
    </div>
  );
  if (tool === "mindmap") return (
    <svg className="peek-map" viewBox="0 0 320 170" aria-hidden="true">
      {[["Line of sight", 60, 40, "#0f5e63"], ["Elevation", 262, 52, "#2f6fd6"], ["Depression", 160, 148, "#1f8a5b"]].map(([name, x, y, colour], i) => (
        at >= i && (
          <g key={name} className="pop">
            <line x1="160" y1="85" x2={x} y2={y} stroke={colour} strokeWidth="3" />
            <rect x={x - 52} y={y - 15} width="104" height="30" rx="13" fill="#fff" stroke={colour} strokeWidth="2.5" />
            <text x={x} y={y}>{at > 3 && i === at % 3 ? "?" : name}</text>
          </g>
        )
      ))}
      <rect x="112" y="68" width="96" height="34" rx="15" fill="#12262b" />
      <text x="160" y="85" className="mid">Angles</text>
    </svg>
  );
  if (tool === "answer") return (
    <div className="peek-talk">
      <p className="peek-book"><b>What is the angle of elevation?</b></p>
      <p className="peek-point"><b>Should:</b>&nbsp;{t("It is the angle you look up from eye level.")}</p>
      {at >= 1 && <p className="peek-point"><b>Good:</b>&nbsp;{t("It lies between the level line and the line of sight.")}</p>}
      {at >= 2 && <p className="peek-point"><b>Best:</b>&nbsp;{t("Draw both lines and mark the angle.")}</p>}
    </div>
  );
  if (tool === "video") return (
    <div className="peek-video">
      <Tower key={at % 4} show={at % 4} />
      <p key={"c" + at} className="caption">{t(SCENES[at % 4])}</p>
      <progress max="4" value={(at % 4) + 1} aria-label="Video progress" />
    </div>
  );
  if (tool === "reel") {
    const n = at % SLIDES.length;
    return (
      <div className="peek-reel">
        <div className="ticks">{SLIDES.map(([name], i) => <i key={name} className={i <= n ? "on" : ""} />)}</div>
        <div key={n} className="slide"><strong>{SLIDES[n][0]}</strong><Tower still /><p>{t(SLIDES[n][1])}</p></div>
      </div>
    );
  }
  if (tool === "cards") return (
    <div className="peek-cards">
      <article><Tower show={1} still /><b>Line of sight</b>{t("Eye to the object, in a straight line.")}</article>
      <article><Tower still /><b>Elevation</b>{t("You look up.")}</article>
      <article><b className="big">↘</b><b>Depression</b>{t("You look down.")}</article>
    </div>
  );
  if (tool === "interact") return (
    <div className="peek-talk">
      {at % 3 === 0 && <><Says who={1} talking text={t("Look up, and the angle from your eye level is elevation.")} /><Tower /></>}
      {at % 3 === 1 && <><Says who={1} text={t("Now it's hidden. Say it back!")} /><p className="peek-you"><Icon name="mic" /> {t("\"When I look up, it's elevation…\"")}</p></>}
      {at % 3 === 2 && (
        <>
          <Says who={1} mood="cheer" text={t("Nice! One thing to add.")} />
          <p className="peek-point"><span className="yes"><Icon name="check" /></span>{t("Looking up means elevation")}</p>
          <p className="peek-point"><span className="no"><Icon name="close" /></span>{t("Missed: it's measured from your eye level")}</p>
        </>
      )}
    </div>
  );
  if (tool === "myway") return (
    <div className="peek-talk">
      <p className="peek-book">The straight line from your eye to the top is called the line of sight.</p>
      {at >= 1 && <p className="peek-mine">{t("You see the top along a straight line from your eye. That is the line of sight.")}</p>}
    </div>
  );
  return (
    <div className="peek-talk">
      <p className="peek-book"><b>Question (2 marks)</b><br />You stand 10 m from a tree and look up at 45°. How far is its top above your eyes?</p>
      {at >= 1 && <p className="peek-hand">tan 45° = h / 10<br />h = 10 m</p>}
      {at >= 2 && <p className="peek-point"><span className="yes"><Icon name="check" /></span><b>2 / 2</b>&nbsp;{t("Right ratio and right answer")}</p>}
    </div>
  );
}

// The walkthrough: a chapter goes up, a line is tapped, then each tool works on that line.
// Each step is [name, how long it stays]. The other tools are there to tap.
const TOUR = [["upload", 2600], ["select", 2600], ["interact", 7600], ["myway", 5200], ["mindmap", 8400],
              ["comic", 5600], ["video", 9800], ["reel", 7400]];
const NAME = Object.fromEntries(GROUPS.flatMap(([, tools]) => tools));
const LINES = [
  "Stand on flat ground and look at the top of a tower.",
  "The angle between the line of sight and the level line from your eye is the angle of elevation.",
  "When you look down at something, the angle is called the angle of depression.",
];

// The student's book, as it looks at this moment of the walkthrough.
function Book({ step }) {
  return (
    <div className="tour-book">
      <p className="tour-file"><Icon name="book" /> Trigonometry.pdf <span>{step === "upload" ? "Uploading…" : "Ready"}</span></p>
      <div className={"tour-page" + (step === "upload" ? " loading" : "")}>
        {step === "upload" && <i className="tour-bar" />}
        {LINES.map((line, i) => (
          <p key={i} className={i === 1 && step !== "upload" ? "picked" : ""}>
            {line}{i === 1 && step === "select" && <span className="tour-finger" aria-hidden="true">👆</span>}
          </p>
        ))}
      </div>
    </div>
  );
}

export default function Peek({ language, onLanguage }) {
  const t = (line) => words[language]?.[line] ?? line; // English is the line itself
  const [step, setStep] = useState("upload");
  // It plays by itself until the visitor takes over, and not for people who ask for less motion.
  const [playing, setPlaying] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [seen, setSeen] = useState(false); // so it starts from the beginning when scrolled to
  const box = useRef(null);
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.25 });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (!playing || !seen) return;
    const at = TOUR.findIndex(([name]) => name === step);
    // After a tool outside the walkthrough, pick it up at the first tool.
    const next = at < 0 ? "interact" : TOUR[(at + 1) % TOUR.length][0];
    const timer = setTimeout(() => setStep(next), at < 0 ? 6000 : TOUR[at][1]);
    return () => clearTimeout(timer);
  }, [step, playing, seen]);

  const tool = ABOUT[step] ? step : null;
  const stage = tool ? 2 : step === "select" ? 1 : 0;
  const show = (id) => { setStep(id); setPlaying(false); };

  return (
    <section id="tour" className="peek" ref={box}>
      <h3>See it work, no sign-in needed</h3>
      <label className="tour-language">See it in
        <select value={language} onChange={(e) => { onLanguage(e.target.value); if (!tool) setStep("interact"); }}>
          {Object.entries(sample.languages).map(([code, l]) => <option key={code} value={code}>{l.name}</option>)}
        </select>
      </label>
      <ol className="tour-steps">
        {[["upload", "Upload a chapter"], ["select", "Select the hard part"], ["interact", "Learn it your way"]].map(([id, words], i) => (
          <li key={id}>
            <button className={i === stage ? "on" : ""} aria-current={i === stage ? "step" : undefined} onClick={() => show(id)}>
              <b>{i + 1}</b> {words}
            </button>
          </li>
        ))}
      </ol>
      <div className="peek-tabs">
        {GROUPS.map(([group, tools]) => (
          <div key={group} role="group" aria-label={group}>
            <h4>{group}</h4>
            {tools.map(([id, name]) => (
              <button key={id} className={id === tool ? "on" : ""} aria-pressed={id === tool} onClick={() => show(id)}>
                <Icon name={id} /> {name}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="tour-stage">
        <Book step={step} />
        <div className="tour-out">
          <p className="tour-title">
            {tool ? <><strong>{NAME[tool]}</strong> {ABOUT[tool]}</>
              : step === "select" ? "Tap the line you don't understand. Only that part is taught."
              : "Add a PDF or a photo of your pages."}
          </p>
          <div className="peek-stage">
            {tool ? <Demo key={tool} tool={tool} t={t} />
              : <p className="tour-wait" key={step}><Icon name={step === "select" ? "mark" : "book"} />
                  {step === "select" ? "Now pick how you want to learn it." : "Reading your chapter…"}</p>}
          </div>
        </div>
      </div>
      <button className="tour-play" onClick={() => setPlaying(!playing)}>
        <Icon name={playing ? "pause" : "play"} /> {playing ? "Pause the walkthrough" : "Play the walkthrough"}
      </button>
      <small>Drawn examples from one lesson, to show what each tool makes. Each lesson also gets its own game.</small>
    </section>
  );
}
