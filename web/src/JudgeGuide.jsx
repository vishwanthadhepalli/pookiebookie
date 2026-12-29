import { useEffect, useRef, useState } from "react";
import Friend from "./Friend.jsx";
import Icon from "./Icon.jsx";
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
  interact: ["understand", "This is LearnInteract. Press Start, listen, then say it back in your own words. Bulbul speaks, Saaras listens and sarvam-105b checks your answer."],
  myway: ["understand", "Here are the book's lines made easy, with the hard words explained. Tap Hear it, or change the language above. That is sarvam-105b with Mayura."],
  mindmap: ["see", "Here is the part as a map. Tap a branch to open it, then try Test my memory."],
  comic: ["see", "The same part as a comic chat. Read it panel by panel."],
  video: ["see", "A short video of the same part, with a script planned and checked before it is drawn."],
  reel: ["see", "ReelLearn covers the whole part like a reel. Swipe through it."],
  cards: ["remember", "Quick cards for recall. Flip through and see what stuck."],
  paper: ["remember", "Write your answer on real paper, photograph it, and get it marked."],
  answer: ["remember", "A model answer: what you should write, what is good to write and what is best."],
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

// How "Show me" does each mission, and what to ring afterwards.
const SHOW = {
  open: [book, ".pane-book"],
  pick: [select, ".pane-book"],
  understand: [() => tool("myway"), ".toolbar"],
  see: [() => tool("mindmap"), ".toolbar"],
  remember: [() => tool("cards"), ".toolbar"],
};

const saved = () => { try { return JSON.parse(localStorage.getItem("judgeTried")) || []; } catch { return []; } };

// What she says now: [a key that changes when the message should, the words, her mood].
function say(seen, tried, next) {
  const name = next && MISSIONS.find(([id]) => id === next)[1];
  const nextUp = next ? ` Still to try: ${name}.` : " You have now tried every part of PookieBookie. Thank you, judge!";
  if (seen.failed) return ["failed", "That one did not work. Tap the same tool again, or try another one. Your selection is still there.", "curious"];
  if (seen.waiting) {
    return ["wait-" + seen.tool, seen.tool === "video"
      ? "A video takes 2 to 3 minutes. Don't wait here: tap Mindmap or Cards, and come back to it."
      : "Sarvam is working on it. The first time takes a few seconds, after that it is saved.", "thinking"];
  }
  if (seen.tool) return [`tool-${seen.tool}-${next}`, TOOLS[seen.tool][1] + nextUp, next ? "happy" : "cheer"];
  if (seen.place === "book") {
    const where = seen.chapter.split(" · ")[0];
    if (!seen.picked) return ["mark-" + where, `${where ? `You are in ${where}. ` : ""}Tap any paragraph you find hard, or take the whole page. Only that part gets taught.`, "happy"];
    return ["picked-" + next, next && next !== "pick"
      ? `Nice marking! Now tap a tool. I would try ${next === "see" ? "Mindmap" : next === "remember" ? "Cards" : "Read my way"} next.`
      : "Nice marking! Now tap any tool above.", "cheer"];
  }
  if (seen.place === "home") {
    if (!tried.length) return ["hello", "Hi, I'm Anu! I will follow along as you explore. Here are three books: one finished, one part way, one just begun. Open any of them.", "happy"];
    return ["back-" + next, next ? `Welcome back! You have tried ${tried.length} of ${MISSIONS.length}.${nextUp}` : nextUp.trim(), next ? "happy" : "cheer"];
  }
  return ["other", "Look around. When you are ready, go back to your books and I will carry on from there.", "happy"];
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
  useEffect(() => {
    const done = [seen.place === "book" && "open", seen.picked && "pick", seen.tool && !seen.failed && TOOLS[seen.tool]?.[0]];
    const fresh = done.filter((id) => id && !tried.includes(id));
    if (!fresh.length) return;
    const all = [...tried, ...fresh];
    localStorage.setItem("judgeTried", JSON.stringify(all));
    setTried(all);
  }, [seen]);

  // Something changed: on a phone, get out of the way of a tool; otherwise come forward and say it.
  useEffect(() => {
    setStuck(false);
    if (phone() && seen.tool) setOpen(false);
    else if (!hidden.current) setOpen(true);
    // Never over a lesson's own voice, so she is silent while a tool is open.
    const later = setTimeout(() => {
      if (touched.current && !hidden.current && !seen.tool && localStorage.getItem("sound") !== "off") speak();
    }, 500);
    const idle = setInterval(() => setNudge((n) => n + 1), IDLE_MS);
    return () => { clearTimeout(later); clearInterval(idle); voice.stop(); };
  }, [key]);

  async function showMe() {
    const [walk, ring] = SHOW[next] || [home, "button.card"];
    setBusy(true);
    setStuck(false);
    try {
      await walk();
      if (phone()) setOpen(false);
      const target = document.querySelector(ring);
      target?.classList.add("guide-here");
      setTimeout(() => target?.classList.remove("guide-here"), 6000);
    } catch {
      setStuck(true);
    }
    setBusy(false);
  }

  const face = <Friend who={1} mood={mood} talking={talking} level={voice.level} />;

  if (!open) {
    return (
      // A new key replays the hop when she has something new to say.
      <button key={key + nudge} className="judge-pill" onClick={() => { hidden.current = false; setOpen(true); }}>
        {face} {seen.waiting ? "Anu · while you wait" : next ? `Anu · ${tried.length} of ${MISSIONS.length} tried` : "Anu · all tried!"}
      </button>
    );
  }
  return (
    <aside className="judge-guide" aria-label="Judge's guide" ref={card}>
      <header>
        <ol>
          {MISSIONS.map(([id, name]) => (
            <li key={id} className={tried.includes(id) ? "done" : id === next ? "next" : ""}>
              {tried.includes(id) && <Icon name="check" />} {name}
            </li>
          ))}
        </ol>
        <button className="link" onClick={() => { hidden.current = true; voice.stop(); setOpen(false); }}>Hide</button>
      </header>
      <div className="says">
        <div key={key + nudge} className="guide-face">{face}</div>
        <div>
          <p aria-live="polite">{words}</p>
          <button className="link" onClick={() => (talking ? voice.stop() : speak())}>
            <Icon name={talking ? "pause" : "sound"} /> {talking ? "Stop" : "Hear Anu"}
          </button>
        </div>
      </div>
      {stuck && <p className="status" role="alert">I couldn't open that from here. Go to My Learnings and try again.</p>}
      <button className="show-me" disabled={busy} onClick={showMe}>
        {busy ? "Opening…" : next ? `Show me: ${MISSIONS.find(([id]) => id === next)[1]}` : "Back to my shelf"}
      </button>
    </aside>
  );
}
