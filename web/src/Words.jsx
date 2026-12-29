// The book's hard words, each with what it means in everyday words.
export default function Words({ words }) {
  if (!words?.length) return null;
  return (
    <dl className="words" aria-label="Word meanings">
      {words.map((w) => <div key={w.word}><dt>{w.word}</dt><dd>{w.meaning}</dd></div>)}
    </dl>
  );
}
