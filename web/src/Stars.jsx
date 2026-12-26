import Icon from "./Icon.jsx";
// One star for playing the level, up to two more for explaining it.
export const starsOf = (chapter, i) => (chapter.done[i] ? 1 : 0) + (chapter.explained?.[i] || 0);

export default function Stars({ count }) {
  return (
    <span className="stars" role="img" aria-label={`${count} of 3 stars`}>
      {[1, 2, 3].map((n) => <i key={n} className={n <= count ? "on" : ""}><Icon name="star" /></i>)}
    </span>
  );
}
