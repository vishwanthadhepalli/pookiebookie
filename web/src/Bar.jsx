export const count = (chapters) => ({
  done: chapters.reduce((n, c) => n + Object.keys(c.done).length, 0),
  total: chapters.reduce((n, c) => n + c.lessons.length, 0),
});

export default function Bar({ label, done, total }) {
  const percent = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="bar">
      <span>{label}</span>
      <span>{done}/{total} · {percent}%</span>
      <progress max={total || 1} value={done} aria-label={label} />
    </div>
  );
}
