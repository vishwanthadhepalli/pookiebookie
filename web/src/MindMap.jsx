import { useEffect, useMemo, useRef, useState } from "react";
import { post, saveLanguage } from "./api.js";
import Icon from "./Icon.jsx";
import Replay from "./Replay.jsx";
import useVoice from "./useVoice.js";
import Waiting from "./Waiting.jsx";

const COLOURS = ["#0f5e63", "#2f6fd6", "#1f8a5b", "#0f7c8a", "#b86e00"];

// Every idea in the order the book teaches it, the topic first. A detail takes its main idea's colour.
function ideas(map) {
  return [{ name: map.title, depth: 0, colour: "#12262b" },
    ...map.branches.flatMap((branch, i) => [{ ...branch, depth: 1, colour: COLOURS[i] },
      ...branch.points.map((point) => ({ ...point, depth: 2, colour: COLOURS[i] }))])];
}

// A flat map: the topic on top, a trunk down the middle, main ideas left and right, details under each.
function Tree({ nodes, links, picked, hidden, onPick }) {
  const chosen = picked ? nodes[picked].name : "";
  const related = new Set(links.flatMap((l) => (l.from === chosen ? [l.to] : l.to === chosen ? [l.from] : [])));
  const box = useRef(null);
  useEffect(() => { box.current.querySelector(".on")?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [picked]);

  function bubble(i) {
    const node = nodes[i], secret = i > 0 && hidden.has(node.name);
    return (
      <button className={`node depth${node.depth}` + (picked === i ? " on" : "") + (related.has(node.name) ? " related" : "")}
              style={{ "--c": node.colour }} aria-label={secret ? "Hidden idea. Tap to check." : undefined}
              aria-pressed={picked === i} onClick={() => onPick(i)}>
        {secret ? "?" : node.name}
      </button>
    );
  }

  const branches = []; // each main idea's place in the list, with its details'
  nodes.forEach((node, i) => (node.depth === 1 ? branches.push([i]) : node.depth === 2 && branches.at(-1).push(i)));
  return (
    <div className="tree" ref={box} role="group" aria-label="Mind map">
      {bubble(0)}
      <div className={"branches" + (branches.length === 1 ? " single" : "")}>
        {branches.map(([top, ...points]) => (
          <div key={top} className="branch" style={{ "--c": nodes[top].colour }}>
            {bubble(top)}
            {points.length > 0 && <ul>{points.map((i) => <li key={i}>{bubble(i)}</li>)}</ul>}
          </div>
        ))}
      </div>
    </div>
  );
}

function Chart({ learningId, chapterId, blocks, language, active, onLight }) {
  const [map, setMap] = useState(null);
  const [error, setError] = useState("");
  const [picked, setPicked] = useState(null);
  const [hidden, setHidden] = useState(new Set()); // names still to be remembered
  const [testing, setTesting] = useState(false);
  const voice = useVoice(language, setError);
  const nodes = useMemo(() => (map ? ideas(map) : []), [map]);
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
  // Said one by one, in the order the book teaches them; each is ringed as it is said.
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
  if (!map) return <div className="along-wait"><Waiting seconds={8} message="Drawing your map…" /></div>;
  const total = nodes.length - 1;
  return (
    <>
      {error && <p className="status" role="alert">{error}</p>}
      <Tree nodes={nodes} links={map.links} picked={picked} hidden={hidden} onPick={pick} />
      <p className="status" role="status">
        {testing ? (hidden.size ? `Guess each ? then tap it to check · ${total - hidden.size}/${total}` : `You opened all ${total}. Try once more?`)
          : "Tap an idea to open it."}
      </p>
      {node && picked > 0 && (
        <article className="idea" style={{ borderColor: node.colour }} aria-live="polite">
          <strong>{node.name}</strong>
          {node.line && <p>{node.line}</p>}
          {node.hook && <p className="hook"><Icon name="idea" /> {node.hook}</p>}
          {map.links.filter((l) => l.from === node.name || l.to === node.name).map((l) => {
            const [from, to] = [l.from, l.to].map((name) => (hidden.has(name) ? "?" : name));
            return <p key={l.from + l.to} className="link">{from} <em>{l.how}</em> {to}</p>;
          })}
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

// A map of the marked part, to understand how the ideas hang together and remember them.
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
