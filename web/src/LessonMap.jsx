import { useEffect, useRef, useState } from "react";

import BookPart from "./BookPart.jsx";
import Stars, { starsOf } from "./Stars.jsx";
import TeachBack from "./TeachBack.jsx";
import Icon from "./Icon.jsx";

const STEP = 120;
const X = [50, 76, 50, 24]; // percent across, so the path winds

export default function LessonMap({ learningId, chapter, onPlay, onScore }) {
  const [reading, setReading] = useState(false);
  const [teaching, setTeaching] = useState(false);
  const done = chapter.lessons.map((_, i) => !!chapter.done[i]);
  const here = done.indexOf(false); // first lesson not finished
  const [picked, setPicked] = useState(null);
  const current = useRef(null);
  useEffect(() => {
    setPicked(null);
    // Bring "You are here" into view once you are past the start.
    if (here > 0) current.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [chapter.id]);
  const chosen = chapter.lessons[picked];
  const height = chapter.lessons.length * STEP;
  const point = (i) => [X[i % X.length], i * STEP + STEP / 2];
  const path = chapter.lessons.map((_, i) => {
    const [x, y] = point(i);
    if (!i) return `M ${x} ${y}`;
    const [px, py] = point(i - 1);
    return `C ${px} ${py + STEP / 2}, ${x} ${y - STEP / 2}, ${x} ${y}`;
  }).join(" ");

  return (
    <div className="map" style={{ height }}>
      <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
        <path d={path} />
      </svg>
      <ol>
        {chapter.lessons.map((lesson, i) => {
          const [x, y] = point(i);
          const state = done[i] ? "done" : i === here ? "here" : "ahead";
          return (
            <li key={i} ref={i === here ? current : null} className={state} style={{ left: `${x}%`, top: y, "--i": i }}>
              <button onClick={() => setPicked(i)}
                      aria-label={`Lesson ${i + 1}: ${lesson.name}${done[i] ? ", completed" : ""}`}>
                {done[i] ? <Icon name="star" /> : i + 1}
              </button>
              {i === here && <em>You are here</em>}
              <span>{lesson.name}</span>
              <small className={"level " + lesson.level}>{lesson.level}</small>
              {starsOf(chapter, i) > 0 && <Stars count={starsOf(chapter, i)} />}
            </li>
          );
        })}
      </ol>
      {here === -1 && <p className="status">Chapter complete!</p>}
      {chosen && reading && (
        <BookPart learningId={learningId} chapterId={chapter.id} lesson={chosen} onClose={() => setReading(false)} />
      )}
      {chosen && teaching && (
        <TeachBack learningId={learningId} chapter={chapter} number={picked} onScore={onScore} onClose={() => setTeaching(false)} />
      )}
      {chosen && !reading && !teaching && (
        <div className="sheet-back" onClick={() => setPicked(null)}>
          <div className="sheet" role="dialog" aria-label={chosen.name} onClick={(e) => e.stopPropagation()}
               onKeyDown={(e) => e.key === "Escape" && setPicked(null)}>
            <small className={"tag level " + chosen.level}>{chosen.level}</small>
            <h3>{picked + 1}. {chosen.name}</h3>
            <p>{chosen.must_understand}</p>
            <button className="primary" autoFocus onClick={() => onPlay(picked)}>
              {done[picked] ? <><Icon name="replay" /> Play again</> : <><Icon name="play" /> Play level</>}
            </button>
            <button className="book" onClick={() => setTeaching(true)}><Icon name="mic" /> Explain it to Anu</button>
            {chosen.places?.length > 0 && (
              <button className="book" onClick={() => setReading(true)}><Icon name="book" /> Book part</button>
            )}
            <button className="quiet" onClick={() => setPicked(null)}>Not now</button>
          </div>
        </div>
      )}
    </div>
  );
}
