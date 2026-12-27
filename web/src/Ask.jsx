import { useEffect, useState } from "react";
import { send } from "./api.js";
import useRecorder from "./useRecorder.js";
import Icon from "./Icon.jsx";
import Progress from "./Progress.jsx";

// Ask a doubt about the highlighted part by voice, and hear the answer.
export default function Ask({ where, blocks, language, onStart, onState }) {
  const [thinking, setThinking] = useState(false);
  const [reply, setReply] = useState(null);
  const [error, setError] = useState("");
  const [answering, setAnswering] = useState(false);
  const { recording, start, stop, audio, alive } = useRecorder(answer, setError);

  // Lets the characters on screen listen, think and answer along.
  useEffect(() => {
    onState?.(recording ? "listening" : thinking ? "thinking" : answering ? "talking" : null);
  }, [recording, thinking, answering]);
  useEffect(() => () => onState?.(null), []);

  async function answer(blob) {
    setThinking(true);
    try {
      const data = await send(`/api/ask?${new URLSearchParams({ ...where, blocks: blocks.join(), language })}`, blob);
      if (!alive.current) return;
      setReply(data);
      audio.current.onplay = () => setAnswering(true);
      audio.current.onpause = audio.current.onended = () => setAnswering(false);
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
        {recording ? <><Icon name="stop" /> Listening… tap when done</> : thinking ? "Thinking…" : <><Icon name="mic" /> Ask your doubt</>}
      </button>
      {thinking && <Progress seconds={6} label="Answering your doubt" />}
      {error && <p className="status" role="alert">{error}</p>}
      {reply && (
        <div className="reply" aria-live="polite">
          <p className="you">{reply.question}</p>
          {!reply.in_book && <p className="outside">Not from your book · check it with your teacher or another source</p>}
          {reply.saw_picture && <small className="saw">Looked at your picture</small>}
          <p>{reply.answer}</p>
          <button onClick={() => { audio.current.currentTime = 0; audio.current.play(); }}><Icon name="sound" /> Hear again · {reply.language}</button>
        </div>
      )}
    </div>
  );
}
