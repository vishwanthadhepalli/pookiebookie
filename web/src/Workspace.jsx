import { useEffect, useRef, useState } from "react";
import { api, fetchFile, post } from "./api.js";
import Bar, { count } from "./Bar.jsx";
import { crop, drawPages, Page, style } from "./BookPart.jsx";
import LessonMap from "./LessonMap.jsx";
import MindMap from "./MindMap.jsx";
import ModelAnswer from "./ModelAnswer.jsx";
import MyWay from "./MyWay.jsx";
import Paper from "./Paper.jsx";
import Tutor from "./Tutor.jsx";
import ReadAlong from "./ReadAlong.jsx";
import Reel from "./Reel.jsx";
import Icon from "./Icon.jsx";
import Progress from "./Progress.jsx";
import { track } from "./track.js";
import { GROUPS, TOOLS } from "./tools.js";

const FROM_MARKS = ["cards", "comic", "video"];

// The book to read on the left, the tools that help beside it, and the lesson map.
export default function Workspace({ learningId, chapter, onPlay, onScore }) {
  const base = `/api/learnings/${learningId}/chapters/${chapter.id}`;
  const [pages, setPages] = useState(null);
  const [blocks, setBlocks] = useState([]);
  const [chosen, setChosen] = useState(new Set());
  // With a mouse you can mark and still scroll; on a touch screen marking has to be switched on.
  const [marking, setMarking] = useState(() => matchMedia("(pointer: fine)").matches);
  const [tool, setTool] = useState(null);
  // The marked parts each tool is teaching. LearnInteract stays running while you look at other tools.
  const [taken, setTaken] = useState({ read: null, interact: null, reel: null, paper: null, myway: null, mindmap: null, answer: null });
  const [focus, setFocus] = useState(null); // what LearnInteract wants from the book
  const [error, setError] = useState("");
  const book = useRef(null);
  const tools = useRef(null);
  // The lesson map can be folded away to give the book and tools its room. On a phone it starts folded.
  const [map, setMap] = useState(() => {
    const saved = localStorage.getItem("map");
    return saved ? saved !== "off" : matchMedia("(min-width: 1000px)").matches;
  });
  // A page shrunk to a phone's width has tiny print, so it can be blown up and panned.
  const [big, setBig] = useState(false);
  function toggleMap() {
    localStorage.setItem("map", map ? "off" : "on");
    setMap(!map);
  }

  // Where each section sits. Without it nothing can be tapped, so say what is happening.
  const [waiting, setWaiting] = useState(false);
  const [untappable, setUntappable] = useState("");
  function findSections() {
    setUntappable("");
    const slow = setTimeout(() => setWaiting(true), 1500);
    api(`${base}/blocks`).then(setBlocks).catch((e) => setUntappable(e.message))
      .finally(() => { clearTimeout(slow); setWaiting(false); });
  }

  useEffect(() => {
    findSections();
    fetchFile(`${base}/file`).then((blob) => drawPages(blob, chapter.pages)).then(setPages).catch((e) => setError(e.message));
  }, []);

  const group = FROM_MARKS.includes(tool) ? "read" : tool;

  // On a phone the tool opens below the book and the toolbar, so bring it into view.
  useEffect(() => {
    if (!tool || !matchMedia("(max-width: 999px)").matches) return;
    const frame = requestAnimationFrame(() =>
      tools.current.querySelector(".tool-body:not([hidden])")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [tool, taken[group]]);

  // Keep the part being talked about in view.
  useEffect(() => {
    const spot = book.current.querySelector(".spot");
    if (!spot) return;
    const top = spot.getBoundingClientRect().top - book.current.getBoundingClientRect().top + book.current.scrollTop;
    book.current.scrollTo({ top: top - book.current.clientHeight / 3, behavior: "smooth" });
  }, [focus?.now?.map((b) => b.id).join(), pages]);

  const mark = (ids, on) => setChosen((old) => {
    if (ids.every((id) => old.has(id) === on)) return old;
    const next = new Set(old);
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
    return next;
  });

  const marks = [...chosen].sort((a, b) => a - b);

  // Until the student has tapped once, a finger shows where.
  const [tapped, setTapped] = useState(() => localStorage.getItem("tapped") === "yes");
  useEffect(() => {
    if (!chosen.size || tapped) return;
    localStorage.setItem("tapped", "yes");
    setTapped(true);
  }, [chosen.size]);
  // Point at running text: a wide, short-ish box, not a heading, page number or big picture.
  const here = !tapped && !focus && (blocks.find(({ box: [x0, y0, x1, y1] }) => x1 - x0 > 0.45 && y1 - y0 > 0.03 && y1 - y0 < 0.3) || blocks[0]);

  // Once the marking pauses, ask which tool suits what was marked. Not after a tool has been picked.
  const [hint, setHint] = useState(null);
  useEffect(() => {
    if (!marks.length || tool) return;
    const key = marks.join();
    const timer = setTimeout(() => {
      post(`${base}/suggest?blocks=${key}`, {}).then((h) => setHint({ ...h, key })).catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, [marks.join(), !!tool]);
  const best = !tool && hint?.key === marks.join() ? hint : null; // never for other marks, or over a choice
  const { read, interact, reel, paper, myway, mindmap, answer } = taken;
  const stale = taken[group] && marks.length > 0 && marks.join() !== taken[group].blocks.join();

  function take(name) {
    const picked = blocks.filter((b) => chosen.has(b.id));
    const images = picked.slice(0, 4).map((b) => crop(pages?.find((p) => p.number === b.page)?.element, b.box));
    setTaken((old) => ({ ...old, [name]: { blocks: marks, images } }));
  }

  function open(id) {
    track("tool_opened", { tool: id, suggested: best?.tool === id });
    setTool(id);
    const name = FROM_MARKS.includes(id) ? "read" : id;
    // A running lesson or written question is only restarted when you ask for it.
    const running = (name === "interact" || name === "paper") && taken[name];
    if (marks.length && pages && !running) take(name);
  }

  return (
    <div className={"panes" + (map ? "" : " map-off")}>
      <section className="pane pane-book" aria-label="Your book">
        <h3 className="pane-title"><Icon name="book" /> Book</h3>
        <div className="pane-head">
          <button className={"pen" + (marking ? " on" : "")} aria-pressed={marking} onClick={() => setMarking(!marking)}>
            <Icon name="mark" /> Select the parts of the book you want to learn
          </button>
          <button className="zoom" aria-pressed={big} onClick={() => setBig(!big)}>{big ? "Fit page" : "Zoom in"}</button>
          {chosen.size > 0 && <button onClick={() => setChosen(new Set())}>Clear {chosen.size}</button>}
        </div>
        {waiting && <><p className="status" role="status">Getting your pages ready to tap. Just this once, it can take up to a minute.</p><Progress seconds={40} /></>}
        {untappable && (
          <p className="status" role="alert">{untappable} <button onClick={findSections}>Try again</button></p>
        )}
        <div className={"pages" + (focus ? " teaching" : "") + (focus?.cover ? " covered" : "") + (big ? " big" : "")} ref={book}>
          {error && <p className="status" role="alert">{error}</p>}
          {!pages && !error && <><p className="status">Opening your book…</p><Progress seconds={5} /></>}
          {pages?.map((page) => (
            <Page key={page.number} page={page} places={[]} marking={marking && !focus?.picks} chosen={chosen}
                  onMark={focus?.picks ? undefined : mark} hint={here && here.page === page.number ? here : null}
                  blocks={blocks.filter((b) => b.page === page.number)}>
              {focus?.now?.filter((b) => b.page === page.number).map((b) => (
                <span key={b.id} className="spot" style={style(b.box)} />
              ))}
              {focus?.picks?.filter((b) => b.page === page.number).map((b) => (
                <button key={b.id} className="pick" style={style(b.box)} aria-label={b.text.slice(0, 80)}
                        onClick={() => focus.onPick(b.id)} />
              ))}
            </Page>
          ))}
        </div>
        {focus?.cover && <p className="cover-note">Your book is covered during the check</p>}
      </section>

      <section className="pane pane-tools" aria-label="Learning tools" ref={tools}>
        <div className="toolbar">
          {GROUPS.map(([group, tools]) => (
            <div key={group} className="tool-group" role="group" aria-label={group} style={{ "--count": tools.length }}>
              <h4>{group}</h4>
              <div>
                {tools.map(([id, name]) => (
                  <button key={id} className={"tool-" + id + (tool === id ? " on" : "") + (best?.tool === id ? " best" : "")}
                          aria-pressed={tool === id} aria-describedby={best?.tool === id ? "why-best" : undefined}
                          onClick={() => open(id)}>
                    <span><Icon name={id} /></span>{name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        {best?.tool && (
          <p className="why-best" id="why-best" role="status">
            <strong>Try {TOOLS.find(([id]) => id === best.tool)[1]}:</strong> {best.why}.
          </p>
        )}
        {!tool && <p className="status">Select the parts you want to learn, then pick a tool.</p>}
        {tool && !taken[group] && (
          <div className="tool-body">
            <p className="status">Mark a part in your book first. Only that part is taught.</p>
            {marks.length > 0 && <button className="primary" onClick={() => take(group)}>Use my marks</button>}
          </div>
        )}
        {stale && <button className="primary" onClick={() => take(group)}>Use my new marks</button>}
        {interact && (
          <div className="tool-body" hidden={tool !== "interact"}>
            <Tutor key={interact.blocks.join()} learningId={learningId} chapterId={chapter.id} blocks={interact.blocks}
                  active={tool === "interact"} onBook={setFocus}
                  onClose={() => { setTaken((old) => ({ ...old, interact: null })); setTool(null); }} />
          </div>
        )}
        {read && (
          <div className="tool-body" hidden={group !== "read"}>
            <ReadAlong key={read.blocks.join()} learningId={learningId} chapterId={chapter.id} {...read}
                       choice={group === "read" ? tool : null} />
          </div>
        )}
        {paper && (
          <div className="tool-body" hidden={tool !== "paper"}>
            <Paper key={paper.blocks.join()} learningId={learningId} chapterId={chapter.id} blocks={paper.blocks}
                   active={tool === "paper"} onBook={setFocus} />
          </div>
        )}
        {answer && (
          <div className="tool-body" hidden={tool !== "answer"}>
            <ModelAnswer key={answer.blocks.join()} learningId={learningId} chapterId={chapter.id} blocks={answer.blocks}
                         active={tool === "answer"} />
          </div>
        )}
        {mindmap && (
          <div className="tool-body" hidden={tool !== "mindmap"}>
            <MindMap key={mindmap.blocks.join()} learningId={learningId} chapterId={chapter.id} blocks={mindmap.blocks}
                     active={tool === "mindmap"}
                     onLight={(ids) => setFocus(ids && { now: blocks.filter((b) => ids.includes(b.id)) })} />
          </div>
        )}
        {tool === "myway" && myway && (
          <div className="tool-body">
            <MyWay key={myway.blocks.join()} learningId={learningId} chapterId={chapter.id} blocks={myway.blocks} />
          </div>
        )}
        {tool === "reel" && reel && (
          <div className="tool-body">
            <Reel key={reel.blocks.join()} learningId={learningId} chapterId={chapter.id} blocks={reel.blocks}
                  onClose={() => setTool(null)} />
          </div>
        )}
      </section>

      <section className="pane pane-map" aria-label="Lesson map">
        <button className="map-toggle" aria-expanded={map} onClick={toggleMap}
                aria-label={map ? "Hide the lesson map" : "Show the lesson map"}>
          <span>{map ? "Hide" : "Lesson map"} {!map && `· ${count([chapter]).done}/${count([chapter]).total}`}</span>
          <Icon name="next" />
        </button>
        <div className="map-body" hidden={!map}>
          <Bar label="Lesson map" {...count([chapter])} />
          <LessonMap learningId={learningId} chapter={chapter} onPlay={onPlay} onScore={onScore} />
        </div>
      </section>
    </div>
  );
}
