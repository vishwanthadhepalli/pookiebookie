import { useEffect, useState } from "react";
import Icon from "./Icon.jsx";
import Progress from "./Progress.jsx";

const LINES = ["Reading your chapter…", "Inventing a game…", "Drawing the world…", "Adding the challenge…", "Almost there…"];
const spot = (n) => ({ left: `${8 + ((n * 47) % 76)}%`, top: `${6 + ((n * 61) % 78)}%` });

// Something to do while a game is being built.
export default function Waiting({ message, seconds }) {
  const [line, setLine] = useState(0);
  const [popped, setPopped] = useState(0);
  const [bubbles, setBubbles] = useState([1, 2, 3, 4]);

  useEffect(() => {
    const timer = setInterval(() => setLine((n) => Math.min(n + 1, LINES.length - 1)), 6000);
    return () => clearInterval(timer);
  }, []);

  function pop(id) {
    setPopped((n) => n + 1);
    setBubbles((list) => list.map((b) => (b === id ? Math.max(...list) + 1 : b)));
  }

  return (
    <div className="waiting">
      <div className="mascot" aria-hidden="true"><Icon name="book" /></div>
      <p role="status">{message || LINES[line]}</p>
      <Progress seconds={seconds} />
      <small>Pop the bubbles while you wait · {popped} popped</small>
      <div className="bubbles">
        {bubbles.map((id) => (
          <button key={id} style={spot(id)} onPointerDown={() => pop(id)} aria-label="Pop bubble" />
        ))}
      </div>
    </div>
  );
}
