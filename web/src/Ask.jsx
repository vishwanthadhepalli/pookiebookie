import { useEffect, useRef, useState } from "react";
import { send } from "./api.js";

const MAX_MS = 25000; // Sarvam's speech to text takes up to 30 seconds

// Ask a doubt about the highlighted part by voice, and hear the answer.
export default function Ask({ where, box, language, onStart }) {
  const [state, setState] = useState("idle"); // idle | recording | thinking
  const [reply, setReply] = useState(null);
  const [error, setError] = useState("");
  const recorder = useRef(null);
  const audio = useRef(null);
  const timer = useRef(0);
  const alive = useRef(true);

  useEffect(() => () => {
    alive.current = false;
    clearTimeout(timer.current);
    if (recorder.current?.state === "recording") recorder.current.stop();
    audio.current?.pause();
  }, []);

  async function start() {
    onStart();
    setError("");
    setReply(null);
    audio.current?.pause();
    audio.current ||= new Audio(); // made during the tap, so phones let it play later
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const chunks = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (alive.current) answer(new Blob(chunks, { type: rec.mimeType.split(";")[0] }));
      };
      recorder.current = rec;
      rec.start();
      setState("recording");
      timer.current = setTimeout(stop, MAX_MS);
    } catch {
      setError("I can't use your microphone. Allow it in the browser and try again.");
    }
  }

  function stop() {
    clearTimeout(timer.current);
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  async function answer(blob) {
    setState("thinking");
    const [x1, y1, x2, y2] = box;
    try {
      const data = await send(`/api/ask?${new URLSearchParams({ ...where, x1, y1, x2, y2, language })}`, blob);
      if (!alive.current) return;
      setReply(data);
      audio.current.src = "data:audio/mpeg;base64," + data.audio;
      audio.current.play().catch(() => {});
    } catch (e) {
      setError(e.message);
    } finally {
      setState("idle");
    }
  }

  return (
    <div className="ask">
      <button className={state} disabled={state === "thinking"} onClick={state === "recording" ? stop : start}>
        {state === "recording" ? "⏹ Listening… tap when done" : state === "thinking" ? "Thinking…" : "🎤 Ask your doubt"}
      </button>
      {error && <p className="status" role="alert">{error}</p>}
      {reply && (
        <div className="reply" aria-live="polite">
          <p className="you">{reply.question}</p>
          <p>{reply.answer}</p>
          <button onClick={() => { audio.current.currentTime = 0; audio.current.play(); }}>🔊 Hear again · {reply.language}</button>
        </div>
      )}
    </div>
  );
}
