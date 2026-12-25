import { useEffect, useRef, useState } from "react";
import { post } from "./api.js";

const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";

// Speaks lines one after another and says which one is playing.
export default function useVoice(language, onError) {
  const [active, setActive] = useState(-1);
  const audio = useRef(null);
  const run = useRef(0); // bumping it stops whatever is playing
  const heard = useRef(new Map()); // replays don't pay for speech twice

  function stop() {
    run.current += 1;
    audio.current?.pause();
    setActive(-1);
  }

  async function play(lines, offset = 0) {
    stop();
    const mine = run.current;
    // Phones only allow sound that starts with a tap, so unlock one player right away.
    if (!audio.current) {
      audio.current = new Audio(SILENCE);
      audio.current.play().catch(() => {});
    }
    try {
      for (let i = 0; i < lines.length && mine === run.current; i++) {
        setActive(offset + i);
        const { text, voice = 0, load } = lines[i]; // `load` fetches speech that is already saved
        const key = language + voice + text;
        if (!heard.current.has(key)) heard.current.set(key, load ? await load() : (await post("/api/speak", { text, language, voice })).audio);
        if (mine !== run.current) return;
        audio.current.src = "data:audio/mpeg;base64," + heard.current.get(key);
        await audio.current.play();
        await new Promise((done) => { audio.current.onended = audio.current.onpause = done; });
      }
      if (mine === run.current) setActive(-1);
    } catch (e) {
      onError(e.message);
      setActive(-1);
    }
  }

  useEffect(() => () => { run.current += 1; audio.current?.pause(); }, []);
  return { active, play, stop };
}
