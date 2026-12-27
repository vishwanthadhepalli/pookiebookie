import { useEffect, useRef, useState } from "react";
import { post } from "./api.js";

const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";

const STEP = 0.05; // seconds per loudness reading

// Loudness of a clip over time (0 to 1), so a character's mouth can follow the voice.
async function loudness(base64) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const sound = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(bytes.buffer);
  const wave = sound.getChannelData(0);
  const size = Math.round(sound.sampleRate * STEP);
  const levels = [];
  for (let i = 0; i < wave.length; i += size) {
    let sum = 0;
    for (let j = i; j < i + size && j < wave.length; j++) sum += wave[j] * wave[j];
    levels.push(Math.sqrt(sum / size));
  }
  const top = Math.max(...levels) || 1;
  return levels.map((v) => v / top);
}

// Speaks lines one after another and says which one is playing.
export default function useVoice(language, onError) {
  const [active, setActive] = useState(-1);
  const [played, setPlayed] = useState(false); // something has been heard, so it can be replayed
  const audio = useRef(null);
  const run = useRef(0); // bumping it stops whatever is playing
  const heard = useRef(new Map()); // replays don't pay for speech twice

  const levels = useRef(new Map());
  const now = useRef(""); // the clip being played

  // Stable, so a character can keep asking while it draws.
  const [level] = useState(() => () => {
    const player = audio.current;
    if (!player || player.paused) return 0;
    return levels.current.get(now.current)?.[Math.floor(player.currentTime / STEP)] || 0;
  });

  // Phones only allow sound that starts with a tap, so unlock one player during that tap.
  function unlock() {
    if (audio.current) return;
    audio.current = new Audio(SILENCE);
    audio.current.play().catch(() => {});
  }

  // Each clip is fetched once; asking again (or ahead of time) reuses it.
  function clip({ text, voice = 0, load }) {
    const key = language + voice + text;
    if (!heard.current.has(key)) {
      const got = load ? load() : post("/api/speak", { text, language, voice }).then((r) => r.audio);
      heard.current.set(key, got.then((data) => {
        loudness(data).then((v) => levels.current.set(key, v)).catch(() => {});
        return data;
      }).catch((e) => { heard.current.delete(key); throw e; }));
    }
    return [key, heard.current.get(key)];
  }

  function stop() {
    run.current += 1;
    audio.current?.pause();
    setActive(-1);
  }

  async function play(lines, offset = 0) {
    stop();
    const mine = run.current;
    unlock();
    setPlayed(true);
    try {
      for (let i = 0; i < lines.length && mine === run.current; i++) {
        setActive(offset + i);
        const [key, got] = clip(lines[i]); // `load` on a line fetches speech that is already saved
        if (lines[i + 1]) clip(lines[i + 1])[1].catch(() => {}); // next one ready: no gap
        const data = await got;
        if (mine !== run.current) return;
        audio.current.src = "data:audio/mpeg;base64," + data;
        now.current = key;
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
  return { active, played, play, stop, unlock, level };
}
