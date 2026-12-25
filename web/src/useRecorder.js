import { useEffect, useRef, useState } from "react";

const MAX_MS = 25000; // Sarvam's speech to text takes up to 30 seconds

// Tap to record, tap to stop; `onDone` gets the recording. `audio` is a player made during the
// tap, so phones let it play the answer later.
export default function useRecorder(onDone, onError) {
  const [recording, setRecording] = useState(false);
  const recorder = useRef(null);
  const audio = useRef(null);
  const timer = useRef(0);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
      if (recorder.current?.state === "recording") recorder.current.stop();
      audio.current?.pause();
    };
  }, []);

  function stop() {
    clearTimeout(timer.current);
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  async function start() {
    audio.current?.pause();
    audio.current ||= new Audio();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const chunks = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        if (alive.current) onDone(new Blob(chunks, { type: rec.mimeType.split(";")[0] }));
      };
      recorder.current = rec;
      rec.start();
      setRecording(true);
      timer.current = setTimeout(stop, MAX_MS);
    } catch {
      onError("I can't use your microphone. Allow it in the browser and try again.");
    }
  }

  return { recording, start, stop, audio, alive };
}
