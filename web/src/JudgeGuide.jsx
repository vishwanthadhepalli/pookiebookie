import { useCallback, useEffect, useRef, useState } from "react";
import Friend from "./Friend.jsx";
import Icon from "./Icon.jsx";
import Spot from "./Spot.jsx";
import useVoice from "./useVoice.js";

// Anu looks after the judge. She reads the screen (where they are, what is selected, which tool is open,
// whether it is loading or failed), answers that, ticks off what they have tried and offers what is left.
const BOOK = "The Art of War", CHAPTER = "Waging War"; // the chapter that is half done
const IDLE_MS = 20000; // then she speaks up again

const MISSIONS = [
  ["open", "Open a book"],
  ["pick", "Pick a part"],
  ["understand", "Understand"],
  ["see", "Visualize"],
  ["remember", "Remember"],
];

// Each tool: its mission, and what to do with it once it is open.
const TOOLS = {
  interact: ["understand", "Press Start, listen, then say it back. (Bulbul, Saaras)"],
  myway: ["understand", "Your book made easy, hard words explained. (105b, Mayura)"],
  mindmap: ["see", "Tap a branch, then try Test my memory."],
  comic: ["see", "The same part as a comic chat."],
  video: ["see", "A short, checked video of this part."],
  reel: ["see", "Swipe through this part like a reel."],
  cards: ["remember", "Flip the cards and see what stuck."],
  paper: ["remember", "Write on paper, photograph it, get it marked."],
  answer: ["remember", "What to write: good, better and best."],
};

const find = (selector, text) => [...document.querySelectorAll(selector)].find((e) => !text || e.textContent.includes(text));
const marked = () => !!find(".pane-book button", "Clear ") || !!find("button.whole.on");
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

function look() {
  const tool = document.querySelector(".toolbar button.on")?.className.match(/tool-(\w+)/)?.[1] || "";
  const inBody = (selector) => !!document.querySelector(`.tool-body:not([hidden]) ${selector}`);
  return {
    place: document.querySelector(".pane-book") ? "book" : find("button.card") ? "home" : "other",
    chapter: find("nav button.on")?.textContent || "",
    picked: marked(), tool,
    waiting: !!tool && inBody(".waiting"),
    failed: !!tool && inBody("[role=alert]"),
  };
}

async function wait(selector, text) {
  for (let i = 0; i < 80; i++) {
    const found = find(selector, text);
    if (found) return found;
    await pause(100);
  }
  throw new Error("not on screen");
}

async function home() {
  find("button.back")?.click();
  return wait("button.card", BOOK);
}

// Stay in whatever book they chose; only take them to one if they are not in any.
async function book() {
  if (find(".pane-book")) return;
  (await home()).click();
  const tab = await wait("nav button", CHAPTER);
  if (!tab.classList.contains("on")) tab.click();
}

async function select() {
  await book();
  await pause(300); // let the chapter draw
  const page = await wait("button.whole");
  if (!marked()) page.click();
}

async function tool(id) {
  await select();
  await pause(200);
  const button = await wait(".tool-" + id);
  if (!button.classList.contains("on")) button.click();
  button.scrollIntoView({ behavior: "smooth", block: "start" });
}

// How the yellow button does each mission.
const SHOW = {
  open: book,
  pick: select,
  understand: () => tool("myway"),
  see: () => tool("mindmap"),
  remember: () => tool("cards"),
};
const TOOL_FOR = { understand: "myway", see: "mindmap", remember: "cards" };

// Where to tap next, from where they are now.
function pointAt(seen, next) {
  if (!next || (seen.waiting && seen.tool !== "video")) return null;
  if (seen.place === "other") return find("button.back");
  if (seen.place === "home") return find("button.card", BOOK);
  if (seen.failed) return find(".toolbar button.on");
  if (!seen.picked) return find("button.whole");
  if (seen.waiting) return find(".tool-mindmap");
  const want = TOOL_FOR[next] || "myway";
  return seen.tool === want ? null : find(".tool-" + want);
}

const saved = () => { try { return JSON.parse(localStorage.getItem("judgeTried")) || []; } catch { return []; } };

// What she says now: [a key that changes when the message should, the words, her mood]. Short, so she
// takes little room.
function say(seen, tried, next) {
  if (seen.failed) return ["failed", "That didn't work. Tap the tool again, or try another.", "curious"];
  if (seen.waiting) {
    return ["wait-" + seen.tool, seen.tool === "video" ? "A video takes 2 to 3 minutes. Try Mindmap meanwhile."
      : "Sarvam is working on it…", "thinking"];
  }
  if (seen.tool) return [`tool-${seen.tool}`, TOOLS[seen.tool][1], next ? "happy" : "cheer"];
  if (seen.place === "book") {
    if (!seen.picked) return ["mark", "Tap a hard paragraph, or take the whole page.", "happy"];
    return ["picked", "Nice marking! Now tap a tool.", "cheer"];
  }
  if (!next) return ["all", "You've tried everything. Thank you, judge!", "cheer"];
  if (seen.place !== "home") return ["other", "Go back to your books when ready.", "happy"];
  if (!tried.length) return ["hello", "Hi, I'm Anu! Open any of your three books.", "happy"];
  return ["back", "Welcome back! Open a book to carry on.", "happy"];
}

const phone = () => matchMedia("(max-width: 999px)").matches;

export default function JudgeGuide() {
  const [seen, setSeen] = useState(look);
  const [tried, setTried] = useState(saved);
  const [open, setOpen] = useState(true);
  const [nudge, setNudge] = useState(0);
  const [busy, setBusy] = useState(false);
  const [stuck, setStuck] = useState(false);
  const hidden = useRef(false); // they pressed Hide: stay small until they ask
  const touched = useRef(false); // browsers only play sound after a tap
  const card = useRef(null);
  const [muted, setMuted] = useState(() => localStorage.getItem("judgeVoice") !== "on"); // quiet until asked
  const voice = useVoice("en-IN", () => {}); // if speech fails, the words are still on screen
  const talking = voice.active >= 0;

  const next = MISSIONS.find(([id]) => !tried.includes(id))?.[0];
  const [key, words, mood] = say(seen, tried, next);
  const speak = () => { voice.unlock(); voice.play([{ text: words, voice: 1 }]); };

  useEffect(() => {
    const timer = setInterval(() => setSeen((old) => {
      const now = look();
      return JSON.stringify(now) === JSON.stringify(old) ? old : now;
    }), 500);
    // Their own tap comes first: she stops talking and notes that sound is now allowed.
    const tap = (e) => {
      touched.current = true;
      voice.unlock();
      if (!e.target.closest(".judge-guide, .judge-pill")) voice.stop();
    };
    addEventListener("pointerdown", tap);
    return () => { clearInterval(timer); removeEventListener("pointerdown", tap); };
  }, []);

  // Tick off what they have done, however they got there.
  // A tool counts once its result has been on screen for a moment, not as soon as it is tapped.
  useEffect(() => {
    const shown = seen.tool && !seen.waiting && !seen.failed;
    const done = [seen.place === "book" && "open", seen.picked && "pick", shown && TOOLS[seen.tool]?.[0]];
    const fresh = done.filter((id) => id && !tried.includes(id));
    if (!fresh.length) return;
    const later = setTimeout(() => {
      const all = [...tried, ...fresh];
      localStorage.setItem("judgeTried", JSON.stringify(all));
      setTried(all);
    }, shown ? 1500 : 0);
    return () => clearTimeout(later);
  }, [seen]);

  // Something changed: on a phone, get out of the way of a tool; otherwise come forward and say it.
  useEffect(() => {
    setStuck(false);
    if (phone() && seen.tool) setOpen(false);
    else if (!hidden.current) setOpen(true);
    // Never over a lesson's own voice, so she is silent while a tool is open.
    const later = setTimeout(() => {
      if (!muted && touched.current && !hidden.current && !seen.tool) speak();
    }, 500);
    const idle = setInterval(() => setNudge((n) => n + 1), IDLE_MS);
    return () => { clearTimeout(later); clearInterval(idle); voice.stop(); };
  }, [key]);

  async function showMe() {
    setBusy(true);
    setStuck(false);
    try {
      await (SHOW[next] || home)();
      if (phone()) setOpen(false);
    } catch {
      setStuck(true);
    }
    setBusy(false);
  }

  const target = useCallback(() => pointAt(seen, next), [seen, next]);
  const spot = !hidden.current && <Spot target={target} />;
  function toggleVoice() {
    localStorage.setItem("judgeVoice", muted ? "on" : "off");
    setMuted(!muted);
    if (muted) speak();
    else voice.stop();
  }

  const face = <Friend who={1} mood={mood} talking={talking} level={voice.level} />;

  if (!open) {
    return (
      <>
        {spot}
        {/* A new key replays the hop when she has something new to say. */}
        <button key={key + nudge} className="judge-pill" onClick={() => { hidden.current = false; setOpen(true); }}>
          {face} {seen.waiting ? "Anu · while you wait" : next ? `Anu · ${tried.length} of ${MISSIONS.length} tried` : "Anu · all tried!"}
        </button>
      </>
    );
  }
  return (
    <>
    {spot}
    <aside className="judge-guide" aria-label="Judge's guide" ref={card}>
      <div className="says">
        <div key={key + nudge} className="guide-face">{face}</div>
        <p aria-live="polite">{stuck ? "I couldn't open that. Go to My Learnings and try again." : words}</p>
        <button className="small" aria-label="Hide the guide" title="Hide"
                onClick={() => { hidden.current = true; voice.stop(); setOpen(false); }}><Icon name="close" /></button>
      </div>
      <footer>
        <ol aria-label={`${tried.length} of ${MISSIONS.length} tried`}>
          {MISSIONS.map(([id, name]) => (
            <li key={id} title={name} className={tried.includes(id) ? "done" : id === next ? "next" : ""} />
          ))}
        </ol>
        <button className="small" aria-label={muted ? "Turn Anu's voice on" : "Mute Anu"} title={muted ? "Turn Anu's voice on" : "Mute Anu"}
                onClick={toggleVoice}><Icon name={muted ? "mute" : "sound"} /></button>
        <button className="show-me" disabled={busy} onClick={showMe}>
          {busy ? "Opening…" : next ? `${MISSIONS.find(([id]) => id === next)[1]} →` : "My shelf →"}
        </button>
      </footer>
    </aside>
    </>
  );
}
