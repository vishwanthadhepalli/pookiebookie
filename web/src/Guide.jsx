import { useEffect, useRef, useState } from "react";
import Friend from "./Friend.jsx";
import Icon from "./Icon.jsx";
import useVoice from "./useVoice.js";

// The first thing to do with a new book, said in the student's own language.
const TAP = {
  "en-IN": "Select the part you want to learn 👆",
  "tae-IN": "Neenga padikka virumbura part-a select pannunga 👆",
  "hie-IN": "Jo part seekhna hai, usko select karo 👆",
  "ta-IN": "நீங்க படிக்க விரும்புற part-அ select பண்ணுங்க 👆",
  "hi-IN": "जो part सीखना है, उसे select करो 👆",
  "te-IN": "మీరు నేర్చుకోవాలనుకునే part ని select చేయండి 👆",
  "kn-IN": "ನೀವು ಕಲಿಯಬೇಕಾದ part ಅನ್ನ select ಮಾಡಿ 👆",
  "ml-IN": "പഠിക്കേണ്ട part select ചെയ്യൂ 👆",
  "mr-IN": "जो part शिकायचा आहे, तो select करा 👆",
  "bn-IN": "যে part টা শিখতে চাও, সেটা select করো 👆",
  "gu-IN": "જે part શીખવો છે, એને select કરો 👆",
  "pa-IN": "ਜਿਹੜਾ part ਸਿੱਖਣਾ ਹੈ, ਉਹਨੂੰ select ਕਰੋ 👆",
  "od-IN": "ଯେଉଁ part ଶିଖିବାକୁ ଚାହୁଁଛ, ତାକୁ select କରନ୍ତୁ 👆",
};

// Anu shows a new student round. She looks at what is on screen and says what to do next, so it
// follows the student instead of being a slideshow. Each step: when it applies, what to ring, what to say.
// Checked from the last step to the first: the furthest one that applies wins.
const STEPS = [
  ["done", ".play-book .talk, .recall", null,
   "You're all set! Listen, then say it back in your own words. Ask me again any time from Help."],
  ["picked", ".toolbar button.on", null, ""], // a tool is chosen, so she keeps quiet
  ["tutor", ".play-book .tutors", ".play-book .plan",
   "Here's the plan. Pick who teaches you, Arjun or me, then tap Start."],
  ["tool", ".pane-book .pane-head button:nth-child(2)", ".toolbar",
   "Nice marking! Now pick how to learn it. The one with the yellow ring suits this part best."],
  ["mark", ".pages .leaf, .pages figure", ".pane-book",
   TAP["en-IN"]],
  ["upload", ".add-chapter input", ".add-chapter",
   "Now add a chapter. A PDF or a clear photo of the pages is fine."],
  ["create", ".new input", ".new",
   "Hi, I'm Anu! Let's set you up. Type a book or subject name, like Science 10, and create it."],
];
const IDLE_MS = 25000; // then she speaks up again

function look() {
  return STEPS.findIndex(([, when]) => document.querySelector(when));
}

export default function Guide() {
  const [on, setOn] = useState(() => localStorage.getItem("guide") !== "done");
  const [at, setAt] = useState(-1);
  const [nudge, setNudge] = useState(0);
  const touched = useRef(false); // browsers only play sound after a tap
  const mine = TAP[localStorage.getItem("lang")] ? localStorage.getItem("lang") : "en-IN";
  const spoken = STEPS[at]?.[0] === "mark" ? mine : "en-IN"; // the other steps are in English
  const voice = useVoice(spoken, () => {}); // if speech fails, the words are still on screen

  useEffect(() => {
    if (!on) return;
    setAt(look());
    const timer = setInterval(() => setAt(look()), 600);
    const tap = () => { touched.current = true; voice.unlock(); };
    addEventListener("pointerdown", tap);
    return () => { clearInterval(timer); removeEventListener("pointerdown", tap); };
  }, [on]);

  const [id, , ring, english] = STEPS[at] || [];
  const words = id === "mark" ? TAP[mine] : english;
  const speak = () => voice.play([{ text: words.replace(" 👆", ""), voice: 1 }]);

  // Ring the thing to use, and say the step once when it arrives.
  useEffect(() => {
    if (!on || !id || id === "picked") return;
    const target = ring && document.querySelector(ring);
    target?.classList.add("guide-here");
    const later = setTimeout(() => {
      // Not while a lesson is talking, or when the student has turned sound off.
      if (touched.current && localStorage.getItem("sound") !== "off" && id !== "done") speak();
    }, 400);
    const idle = setTimeout(() => setNudge((n) => n + 1), IDLE_MS);
    return () => { clearTimeout(later); clearTimeout(idle); voice.stop(); target?.classList.remove("guide-here"); };
  }, [on, id]);

  function finish() {
    voice.stop();
    localStorage.setItem("guide", "done");
    setOn(false);
  }

  if (on && (at < 0 || id === "picked")) return null; // nothing to say here, such as on the home page
  if (!on) {
    return (
      <button className="guide-help" aria-label="Help" onClick={() => { localStorage.removeItem("guide"); setOn(true); }}>
        <Icon name="idea" /> Help
      </button>
    );
  }
  return (
    <aside className="guide" aria-live="polite">
      {/* A new key restarts the hop, to catch the eye of someone who has stopped. */}
      <div key={nudge} className="guide-face"><Friend who={1} mood={id === "done" ? "cheer" : "happy"}
                                                     talking={voice.active >= 0} level={voice.level} /></div>
      <div>
        <p>{words}</p>
        <button onClick={() => { voice.unlock(); speak(); }}><Icon name="sound" /> Hear it</button>
        <button onClick={finish}>{id === "done" ? "Thanks, Anu" : "Skip the tour"}</button>
      </div>
    </aside>
  );
}
