const PATHS = {
  check: "M5 13l4 4L19 7",
  star: "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.9z",
  book: "M4 5.5C6.5 4 9.5 4 12 6c2.500-2 5.500-2 8-.5v13c-2.500-1.500-5.500-1.500-8 .5-2.500-2-5.500-2-8-.5zM12 6v13",
  play: "M8 5l11 7-11 7z",
  reel: "M4 4h16v16H4zM10 9l5 3-5 3z",
  plus: "M12 5v14M5 12h14",
  back: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
};

export default function Icon({ name }) {
  return (
    <svg className={name === "play" ? "icon solid" : "icon"} viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
