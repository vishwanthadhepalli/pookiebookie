import { useState } from "react";
import { send } from "./api.js";
import useRecorder from "./useRecorder.js";

// Ask a doubt about the highlighted part by voice, and hear the answer.
export default function Ask({ where, box, language, onStart }) {
  const [thinking, setThinking] = useState(false);
  const [reply, setReply] = useState(null);
  const [error, setError] = useState("");
  const { recording, start, stop, audio, alive } = useRecorder(answer, setError);

  async function answer(blob) {
    setThinking(true);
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
      setThinking(false);
    }
  }

  function tap() {
    if (recording) return stop();
    onStart();
    setError("");
    setReply(null);
    start();
  }

  return (
    <div className="ask">
      <button className={recording ? "recording" : ""} disabled={thinking} onClick={tap}>
        {recording ? "⏹ Listening… tap when done" : thinking ? "Thinking…" : "🎤 Ask your doubt"}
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
