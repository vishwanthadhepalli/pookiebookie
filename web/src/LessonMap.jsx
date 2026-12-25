const STEP = 120;
const X = [50, 76, 50, 24]; // percent across, so the path winds

export default function LessonMap({ chapter, onPlay }) {
  const done = chapter.lessons.map((_, i) => !!chapter.done[i]);
  const here = done.indexOf(false); // first lesson not finished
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
            <li key={i} className={state} style={{ left: `${x}%`, top: y }}>
              <button onClick={() => onPlay(i)} title={lesson.must_understand}
                      aria-label={`Lesson ${i + 1}: ${lesson.name}${done[i] ? ", completed" : ""}`}>
                {done[i] ? "★" : i + 1}
              </button>
              {i === here && <em>You are here</em>}
              <span>{lesson.name}</span>
              <small className={"level " + lesson.level}>{lesson.level}</small>
            </li>
          );
        })}
      </ol>
      {here === -1 && <p className="status">Chapter complete! 🎉</p>}
    </div>
  );
}
