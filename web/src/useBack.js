import { useEffect, useRef } from "react";

// The app changes screens without changing the address, so the browser's Back button would
// leave the site. Each open screen adds a history entry, and Back closes the newest one.
const screens = [];
let ours = 0; // Back presses we made ourselves, to drop an entry closed from the screen

addEventListener("popstate", () => {
  if (ours) ours -= 1;
  else screens.pop()?.current();
});

export default function useBack(open, close) {
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    if (!open) return;
    screens.push(latest);
    history.pushState(null, "");
    return () => {
      const at = screens.indexOf(latest);
      if (at < 0) return; // Back closed it, so the entry is already gone
      screens.splice(at, 1);
      ours += 1;
      history.back();
    };
  }, [open]);
}
