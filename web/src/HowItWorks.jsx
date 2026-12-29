import { Fragment } from "react";
import Friend from "./Friend.jsx";
import Icon from "./Icon.jsx";

// The whole app in one glance: three small cartoons, drawn here so they cost nothing to show.
const Book = () => (
  <svg viewBox="0 0 80 64" aria-hidden="true">
    <path d="M8 18 Q24 12 40 20 Q56 12 72 18 V56 Q56 50 40 58 Q24 50 8 56 Z" fill="#fff" stroke="#1e1830" strokeWidth="3" strokeLinejoin="round" />
    <path d="M40 20 V58 M16 30 h16 M16 38 h16 M48 30 h16 M48 38 h16" stroke="#1e1830" strokeWidth="2" />
    <g className="rise"><circle cx="40" cy="14" r="12" fill="#5b3fe0" /><path d="M40 21 V8 M34 13 L40 7 L46 13" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" /></g>
  </svg>
);

const Select = () => (
  <svg viewBox="0 0 80 64" aria-hidden="true">
    <rect x="12" y="4" width="50" height="56" rx="6" fill="#fff" stroke="#1e1830" strokeWidth="3" />
    <rect className="swipe" x="18" y="24" width="38" height="17" rx="3" fill="#ffd45c" />
    <path d="M20 15 h34 M20 29 h34 M20 36 h26 M20 49 h30" stroke="#1e1830" strokeWidth="2.5" strokeLinecap="round" />
    <text className="finger" x="50" y="56" fontSize="24">👆</text>
  </svg>
);

const Tutor = () => (
  <div className="how-tutor" aria-hidden="true">
    <Friend who={1} mood="cheer" />
    <span><Icon name="idea" /></span>
  </div>
);

const STEPS = [
  [Book, "Upload your book"],
  [Select, "Select the concept"],
  [Tutor, "AI helps you visualize, understand and test"],
];

export default function HowItWorks() {
  return (
    <ol className="how" aria-label="How it works">
      {STEPS.map(([Art, words], i) => (
        <Fragment key={words}>
          {i > 0 && <li className="then" aria-hidden="true"><Icon name="next" /></li>}
          <li><Art /><p>{words}</p></li>
        </Fragment>
      ))}
    </ol>
  );
}
