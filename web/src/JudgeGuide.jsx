import { useState } from "react";
import Friend from "./Friend.jsx";
import Icon from "./Icon.jsx";
import useVoice from "./useVoice.js";

// Anu walks the judge through the app. "Show me" presses the same buttons the judge would.
const BOOK = "The Art of War", CHAPTER = "Waging War"; // the chapter that is half done

const find = (selector, text) => [...document.querySelectorAll(selector)].find((e) => !text || e.textContent.includes(text));

async function wait(selector, text) {
  for (let i = 0; i < 80; i++) {
    const found = find(selector, text);
    if (found) return found;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("not on screen");
}

async function home() {
  find("button.back")?.click();
  return wait("button.card", BOOK);
}

async function chapter() {
  if (!find("nav button", CHAPTER)) (await home()).click();
  const tab = await wait("nav button", CHAPTER);
  if (!tab.classList.contains("on")) tab.click();
}

async function select() {
  await chapter();
  await new Promise((r) => setTimeout(r, 300)); // let the chapter change
  const page = await wait("button.whole");
  if (!page.classList.contains("on")) page.click();
}

async function tool(id) {
  await select();
  await new Promise((r) => setTimeout(r, 200));
  const button = await wait(".tool-" + id);
  if (!button.classList.contains("on")) button.click();
  button.scrollIntoView({ behavior: "smooth", block: "start" });
}

const STEPS = [
  { title: "Your ready-made shelf", show: home, ring: "button.card",
    text: "Hi, I'm Anu, your guide. Here are three books, each at a different stage: Geography is finished, The Art of War is part way, and the Naval book has just begun. Stars, streak and badges come from that progress." },
  { title: "Open a book", show: chapter, ring: ".pane-book",
    text: "Let's open The Art of War, chapter Waging War. These are the real pages. Sarvam Document AI read them, and sarvam-105b split the chapter into lessons." },
  { title: "Select the hard part", show: select, ring: ".pane-book",
    text: "Now pick the hard part. A student picks only what they want to learn: tap a paragraph, mark it, or take the whole page. Every tool then teaches just that part." },
  { title: "Understand it", show: () => tool("myway"), ring: ".toolbar",
    text: "Here I make it easy. Read my way puts the book's lines in easy everyday language and explains the hard words (sarvam-105b and Mayura). LearnInteract is a talking tutor that asks you to say it back (Bulbul speaks, Saaras listens)." },
  { title: "Visualize it", show: () => tool("mindmap"), ring: ".toolbar",
    text: "Prefer pictures? Mindmap, Comic, Video and ReelLearn turn the same part into pictures. A new video takes 2 to 3 minutes to make." },
  { title: "Remember it", show: () => tool("cards"), ring: ".toolbar",
    text: "To remember it, use Cards for quick recall, Pen & Paper to write an answer and photograph it, and Model answer to see a good, better and best reply." },
  { title: "See the progress", show: home, ring: "button.card",
    text: "Back on your shelf, each book shows how far you are. Lessons explained in your own words earn stars. That's the whole loop: read, understand, remember." },
];

export default function JudgeGuide() {
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(true);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const step = STEPS[at];
  const voice = useVoice("en-IN", () => {}); // if speech fails, the words are still on screen
  const talking = voice.active >= 0;
  const speak = (words) => { voice.unlock(); voice.play([{ text: words, voice: 1 }]); };

  // Moving is a tap, so she may talk, unless the student has turned sound off.
  const go = (to) => {
    voice.stop();
    setFailed(false);
    setAt(to);
    if (localStorage.getItem("sound") !== "off") speak(STEPS[to].text);
  };
  const hide = () => { voice.stop(); setOpen(false); };
  const face = <Friend who={1} mood={at === STEPS.length - 1 ? "cheer" : "happy"} talking={talking} level={voice.level} />;

  async function showMe() {
    setBusy(true);
    setFailed(false);
    try {
      await step.show();
      // On a phone the card would cover what it is showing.
      if (matchMedia("(max-width: 999px)").matches) hide();
      const target = document.querySelector(step.ring);
      target?.classList.add("guide-here");
      setTimeout(() => target?.classList.remove("guide-here"), 6000);
    } catch {
      setFailed(true);
    }
    setBusy(false);
  }

  if (!open) {
    return (
      <button className="judge-pill" onClick={() => setOpen(true)}>
        {face} Anu · step {at + 1} of {STEPS.length}
      </button>
    );
  }
  return (
    <aside className="judge-guide" aria-label="Judge's guide">
      <header>
        <strong>Step {at + 1} of {STEPS.length}: {step.title}</strong>
        <button className="link" onClick={hide}>Hide</button>
      </header>
      <progress max={STEPS.length} value={at + 1} aria-label="Guide progress" />
      <div className="says">
        {/* A new key restarts the hop, so each step catches the eye. */}
        <div key={at} className="guide-face">{face}</div>
        <div>
          <p aria-live="polite">{step.text}</p>
          <button className="link" onClick={() => (talking ? voice.stop() : speak(step.text))}>
            <Icon name={talking ? "pause" : "sound"} /> {talking ? "Stop" : "Hear Anu"}
          </button>
        </div>
      </div>
      {failed && <p className="status" role="alert">Couldn't open that from here. Go to My Learnings and try again.</p>}
      <footer>
        <button disabled={at === 0} onClick={() => go(at - 1)}>Back</button>
        <button className="show-me" disabled={busy} onClick={showMe}>{busy ? "Opening…" : "Show me"}</button>
        <button onClick={() => (at + 1 < STEPS.length ? go(at + 1) : (hide(), setAt(0)))}>
          {at + 1 < STEPS.length ? "Next" : "Finish"}
        </button>
      </footer>
    </aside>
  );
}
