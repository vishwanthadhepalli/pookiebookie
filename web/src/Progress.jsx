import { useEffect, useState } from "react";

// How far along a wait probably is. The server can't say, so the bar goes by how long such a
// job usually takes (`seconds`), slows as it nears the end and never claims to be finished.
export default function Progress({ seconds = 15, label = "Loading" }) {
  const [waited, setWaited] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => setWaited((Date.now() - start) / 1000), 200);
    return () => clearInterval(timer);
  }, []);
  const done = Math.round(95 * (1 - Math.exp((-2 * waited) / seconds)));
  return (
    <div className="loadbar" role="progressbar" aria-label={label}>
      <i style={{ width: `${Math.max(6, done)}%` }} />
    </div>
  );
}
