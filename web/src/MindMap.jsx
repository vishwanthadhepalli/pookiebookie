import { useEffect, useMemo, useRef, useState } from "react";
import { post, saveLanguage } from "./api.js";
import Icon from "./Icon.jsx";
import Replay from "./Replay.jsx";
import useVoice from "./useVoice.js";
import Waiting from "./Waiting.jsx";

const COLOURS = ["#c2452d", "#2f6fd6", "#1f8a5b", "#8a4fc9", "#b86e00"];
const SIZE = 360, FAR = 900; // the drawing's width and height, and how far the eye is

// Puts every idea somewhere in space: the topic in the middle, main ideas on a ring around it
// (alternately up and down), details just beyond their main idea.
function place(map) {
  const nodes = [{ name: map.title, depth: 0, at: [0, 0, 0], colour: "#1e1830" }];
  const edges = [];
  map.branches.forEach((branch, i) => {
    const turn = (i / map.branches.length) * 2 * Math.PI;
    const high = map.branches.length > 2 ? (i % 2 ? 46 : -46) : 0;
    const top = nodes.push({ ...branch, depth: 1, at: [Math.sin(turn) * 82, high, Math.cos(turn) * 82], colour: COLOURS[i] }) - 1;
    edges.push({ from: 0, to: top, colour: COLOURS[i] });
    branch.points.forEach((point, j) => {
      const spread = turn + (j - (branch.points.length - 1) / 2) * 0.55;
      const at = [Math.sin(spread) * 128, high + (high < 0 ? -1 : 1) * (36 + (j % 2) * 34), Math.cos(spread) * 128];
      const leaf = nodes.push({ ...point, depth: 2, at, colour: COLOURS[i], parent: top }) - 1;
      edges.push({ from: top, to: leaf, colour: COLOURS[i] });
    });
  });
  const find = (name) => nodes.findIndex((n, i) => i && n.name === name);
  map.links.forEach((link) => edges.push({ from: find(link.from), to: find(link.to), how: link.how }));
  return { nodes, edges };
}

// Turn about the upright axis, tip towards the eye, then shrink what is far away.
function project([x, y, z], yaw, tilt) {
  const x1 = x * Math.cos(yaw) + z * Math.sin(yaw), z1 = z * Math.cos(yaw) - x * Math.sin(yaw);
  const y2 = y * Math.cos(tilt) + z1 * Math.sin(tilt), z2 = z1 * Math.cos(tilt) - y * Math.sin(tilt);
  const scale = FAR / (FAR - z2);
  return { x: SIZE / 2 + x1 * scale, y: SIZE / 2 + y2 * scale, z: z2, scale };
}

// A name on at most two lines, so bubbles stay small.
function lines(name) {
  const words = name.split(" ");
  if (words.length < 2 || name.length < 12) return [name];
  let cut = 1;
  while (cut < words.length - 1 && words.slice(0, cut + 1).join(" ").length <= name.length / 2) cut++;
  return [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];
}

function Globe({ map, picked, hidden, onPick }) {
  const { nodes, edges } = useMemo(() => place(map), [map]);
  const [view, setView] = useState({ yaw: 0.4, tilt: -0.25 });
  const drag = useRef(null);
  const touched = useRef(false);
  const goal = useRef(null); // the angle that brings the chosen idea to the front

  useEffect(() => {
    if (picked === null || !picked) return;
    const [x, , z] = nodes[picked].at;
    goal.current = Math.atan2(-x, z);
  }, [picked]);

  // Drift slowly until it is touched; swing round to the chosen idea.
  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = requestAnimationFrame(function tick() {
      frame = requestAnimationFrame(tick);
      setView((old) => {
        if (drag.current) return old;
        if (goal.current !== null) {
          const off = Math.atan2(Math.sin(goal.current - old.yaw), Math.cos(goal.current - old.yaw));
          if (Math.abs(off) < 0.01) { goal.current = null; return old; }
          return { ...old, yaw: old.yaw + off * (still ? 1 : 0.1) };
        }
        return touched.current || still ? old : { ...old, yaw: old.yaw + 0.003 };
      });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const spots = nodes.map((n) => project(n.at, view.yaw, view.tilt));
  const order = nodes.map((_, i) => i).sort((a, b) => spots[a].z - spots[b].z); // far ones first

  return (
    <svg className="globe" viewBox={`0 0 ${SIZE} ${SIZE}`} role="group" aria-label="Mind map. Drag to turn it."
         onPointerDown={(e) => { touched.current = true; goal.current = null; drag.current = { x: e.clientX, y: e.clientY, moved: 0 }; }}
         onPointerMove={(e) => {
           const from = drag.current;
           if (!from) return;
           const dx = e.clientX - from.x, dy = e.clientY - from.y;
           drag.current = { x: e.clientX, y: e.clientY, moved: from.moved + Math.abs(dx) + Math.abs(dy) };
           // Capture only once it is a drag, so a plain tap still reaches its bubble.
           if (drag.current.moved > 6) e.currentTarget.setPointerCapture(e.pointerId);
           setView((v) => ({ yaw: v.yaw + dx * 0.01, tilt: Math.max(-1, Math.min(1, v.tilt - dy * 0.008)) }));
         }}
         onPointerUp={() => { setTimeout(() => (drag.current = null)); }}
         onPointerCancel={() => { drag.current = null; }}>
      {edges.map((e, i) => {
        const a = spots[e.from], b = spots[e.to];
        const near = picked === e.from || picked === e.to;
        return (
          <g key={i}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={e.colour || "#8b8496"} strokeWidth={e.how ? 1.4 : 2.5}
                  strokeDasharray={e.how ? "4 4" : undefined} opacity={e.how && !near ? 0.35 : 0.6} />
            {e.how && near && <text className="how" x={(a.x + b.x) / 2} y={(a.y + b.y) / 2}>{e.how}</text>}
          </g>
        );
      })}
      {order.map((i) => {
        const node = nodes[i], at = spots[i], secret = hidden.has(node.name) && i > 0;
        const words = secret ? ["?"] : lines(node.name);
        const size = [14, 12.5, 11][node.depth];
        const width = Math.max(secret ? 34 : 0, Math.max(...words.map((w) => w.length)) * size * 0.62 + 16);
        const height = words.length * (size + 2) + 12;
        const scale = at.scale * (picked === i ? 1.15 : 1);
        const inside = (v, half) => Math.max(half + 3, Math.min(SIZE - half - 3, v)); // never cut off at an edge
        return (
          <g key={i} className="bubble-node"
             transform={`translate(${inside(at.x, (width * scale) / 2)} ${inside(at.y, (height * scale) / 2)}) scale(${scale})`}
             opacity={picked === i ? 1 : Math.max(0.55, Math.min(1, 0.85 + at.z / 300))}
             role="button" tabIndex="0" aria-label={secret ? "Hidden idea. Tap to check." : node.name}
             onClick={() => { if (!drag.current || drag.current.moved <= 6) onPick(i, nodes); }}
             onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onPick(i, nodes))}>
            <rect x={-width / 2} y={-height / 2} width={width} height={height} rx={height / 2.4}
                  fill={node.depth < 2 ? node.colour : "#fff"} stroke={picked === i ? "#ffb800" : node.colour} strokeWidth={picked === i ? 4 : 2} />
            {words.map((word, row) => (
              <text key={row} y={(row - (words.length - 1) / 2) * (size + 2)} fontSize={size}
                    fill={node.depth < 2 ? "#fff" : "#1e1830"}>{word}</text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

function Chart({ learningId, chapterId, blocks, language, active, onLight }) {
  const [map, setMap] = useState(null);
  const [error, setError] = useState("");
  const [picked, setPicked] = useState(null);
  const [hidden, setHidden] = useState(new Set()); // names still to be remembered
  const [testing, setTesting] = useState(false);
  const voice = useVoice(language, setError);
  const nodes = useMemo(() => (map ? place(map).nodes : []), [map]);
  const node = picked === null ? null : nodes[picked];
  const secret = node && hidden.has(node.name);

  useEffect(() => {
    post(`/api/learnings/${learningId}/chapters/${chapterId}/mindmap?language=${language}&blocks=${blocks.join()}`, {})
      .then(setMap).catch((e) => setError(e.message));
  }, []);

  useEffect(() => { if (!active) voice.stop(); }, [active]);
  // Light the book's lines behind the chosen idea, unless it is still being remembered.
  useEffect(() => {
    onLight(active && node && !secret && node.block !== null && node.block !== undefined ? [node.block] : null);
  }, [active, picked, hidden]);
  useEffect(() => () => onLight(null), []);

  const words = (n) => [n.name, n.line, n.hook].filter(Boolean).join(". ");
  // Said one by one, in the order the book teaches them; the map turns to each.
  const tour = () => nodes.slice(1).map((n) => ({ text: words(n), voice: 1 }));
  const touring = useRef(false);
  useEffect(() => { if (touring.current && voice.active >= 0) setPicked(voice.active + 1); }, [voice.active]);
  function walk() {
    setHidden(new Set());
    setTesting(false);
    touring.current = true;
    voice.play(tour());
  }

  function pick(i) {
    touring.current = false;
    voice.stop();
    setPicked(i);
    if (i && hidden.has(nodes[i].name)) {
      setHidden((old) => new Set([...old].filter((name) => name !== nodes[i].name)));
    }
  }

  function test() {
    touring.current = false;
    voice.stop();
    setPicked(null);
    setTesting(!testing);
    setHidden(testing ? new Set() : new Set(nodes.slice(1).map((n) => n.name)));
  }

  if (error && !map) return <p className="status" role="alert">{error}</p>;
  if (!map) return <div className="along-wait"><Waiting message="Drawing your map…" /></div>;
  const total = nodes.length - 1;
  return (
    <>
      {error && <p className="status" role="alert">{error}</p>}
      <Globe map={map} picked={picked} hidden={hidden} onPick={pick} />
      <p className="status" role="status">
        {testing ? (hidden.size ? `Guess each ? then tap it to check · ${total - hidden.size}/${total}` : `You opened all ${total}. Try once more?`)
          : "Drag to turn it. Tap a bubble to open it."}
      </p>
      {node && picked > 0 && (
        <article className="idea" style={{ borderColor: node.colour }} aria-live="polite">
          <strong>{node.name}</strong>
          {node.line && <p>{node.line}</p>}
          {node.hook && <p className="hook"><Icon name="idea" /> {node.hook}</p>}
          <button onClick={() => { touring.current = false; voice.play([{ text: words(node), voice: 1 }]); }}><Icon name="sound" /> Hear it</button>
        </article>
      )}
      <div className="map-actions">
        <button className="primary" onClick={() => (voice.active >= 0 ? voice.stop() : walk())}>
          {voice.active >= 0 ? <><Icon name="pause" /> Stop</> : <><Icon name="play" /> Walk me through</>}
        </button>
        {voice.played && <Replay onClick={walk} />}
        <button aria-pressed={testing} onClick={test}><Icon name={testing ? "check" : "help"} /> {testing ? "Show all" : "Test my memory"}</button>
      </div>
    </>
  );
}

// A turning map of the marked part, to understand how the ideas hang together and remember them.
export default function MindMap(props) {
  const [language, setLanguage] = useState(localStorage.getItem("lang") || "ta-IN");
  const [languages, setLanguages] = useState({});
  useEffect(() => { fetch("/api/languages").then((r) => r.json()).then(setLanguages).catch(() => {}); }, []);
  return (
    <div className="mindmap">
      <label className="written">Show it in
        <select value={language} onChange={(e) => { saveLanguage(e.target.value).catch(() => {}); setLanguage(e.target.value); }}>
          {Object.entries(languages).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </select>
      </label>
      <Chart key={language} language={language} {...props} />
    </div>
  );
}
