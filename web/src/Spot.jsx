import { useEffect, useState } from "react";

// A ring and a finger on the thing to tap next. It is drawn over the page, so nothing moves to make
// room for it, and it lets taps through. If the thing is scrolled away, the finger says which way.
export default function Spot({ target }) {
  const [box, setBox] = useState(null);

  useEffect(() => {
    let frame;
    const follow = () => {
      const r = target()?.getBoundingClientRect();
      const now = r?.width ? [r.left, r.top, r.width, r.height].map(Math.round) : null;
      setBox((old) => (String(old) === String(now) ? old : now));
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [target]);

  if (!box) return null;
  const [left, top, width, height] = box;
  const middle = Math.min(Math.max(left + width / 2 - 16, 4), innerWidth - 40);
  if (top + height < 0 || top > innerHeight) {
    const above = top < 0;
    return <span className="judge-finger" aria-hidden="true" style={{ left: middle, [above ? "top" : "bottom"]: 6 }}>{above ? "👆" : "👇"} scroll</span>;
  }
  const below = top + height + 40 < innerHeight;
  return (
    <>
      <span className="judge-spot guide-here" aria-hidden="true" style={{ left, top, width, height }} />
      <span className="judge-finger" aria-hidden="true" style={{ left: middle, top: below ? top + height + 2 : top - 36 }}>{below ? "👆" : "👇"}</span>
    </>
  );
}
