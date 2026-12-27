import { useEffect, useRef, useState } from "react";
import { api, fetchFile, post } from "./api.js";
import Bar, { count } from "./Bar.jsx";
import { crop, drawPages, Page, style } from "./BookPart.jsx";
import LessonMap from "./LessonMap.jsx";
import MyWay from "./MyWay.jsx";
import Paper from "./Paper.jsx";
import Tutor from "./Tutor.jsx";
import ReadAlong from "./ReadAlong.jsx";
import Reel from "./Reel.jsx";
import Icon from "./Icon.jsx";
import { track } from "./track.js";

const TOOLS = [["interact", "LearnInteract"], ["cards", "Cards"], ["comic", "Comic"],
               ["video", "Video"], ["reel", "ReelLearn"], ["paper", "Pen & Paper"], ["myway", "Read my way"]];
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
  const [taken, setTaken] = useState({ read: null, interact: null, reel: null, paper: null, myway: null });
  const [focus, setFocus] = useState(null); // what LearnInteract wants from the book
  const [error, setError] = useState("");
  const book = useRef(null);

  useEffect(() => {
    api(`${base}/blocks`).then(setBlocks).catch((e) => setError(e.message));
    fetchFile(`${base}/file`).then((blob) => drawPages(blob, chapter.pages)).then(setPages).catch((e) => setError(e.message));
  }, []);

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

  // Once the marking pauses, ask which tool suits what was marked.
  const [hint, setHint] = useState(null);
  useEffect(() => {
    if (!marks.length) return;
    const key = marks.join();
    const timer = setTimeout(() => {
      post(`${base}/suggest?blocks=${key}`, {}).then((h) => setHint({ ...h, key })).catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, [marks.join()]);
  const best = hint?.key === marks.join() ? hint : null; // never a suggestion for other marks
  const group = FROM_MARKS.includes(tool) ? "read" : tool;
  const { read, interact, reel, paper, myway } = taken;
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
    <div className="panes">
      <section className="pane pane-book" aria-label="Your book">
        <div className="pane-head">
          <button className={"pen" + (marking ? " on" : "")} aria-pressed={marking} onClick={() => setMarking(!marking)}>
            <Icon name="mark" /> {marking ? "SpotLearn is on: swipe or tap what you want" : "SpotLearn: mark what's hard"}
          </button>
          {chosen.size > 0 && <button onClick={() => setChosen(new Set())}>Clear {chosen.size}</button>}
        </div>
        <div className={"pages" + (focus ? " teaching" : "") + (focus?.cover ? " covered" : "")} ref={book}>
          {error && <p className="status" role="alert">{error}</p>}
          {!pages && !error && <p className="status">Opening your book…</p>}
          {pages?.map((page) => (
            <Page key={page.number} page={page} places={[]} marking={marking && !focus?.picks} chosen={chosen} onMark={mark}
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

      <section className="pane pane-tools" aria-label="Learning tools">
        <div className="toolbar">
          {TOOLS.map(([id, name]) => (
            <button key={id} className={"tool-" + id + (tool === id ? " on" : "") + (best?.tool === id ? " best" : "")}
                    aria-pressed={tool === id} aria-describedby={best?.tool === id ? "why-best" : undefined}
                    onClick={() => open(id)}>
              <span><Icon name={id} /></span>{name}
            </button>
          ))}
        </div>
        {best?.tool && (
          <p className="why-best" id="why-best" role="status">
            <strong>Try {TOOLS.find(([id]) => id === best.tool)[1]}:</strong> {best.why}.
          </p>
        )}
        {!tool && <p className="status">Mark what you want in your book, then pick a tool.</p>}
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
        <Bar label="Lesson map" {...count([chapter])} />
        <LessonMap learningId={learningId} chapter={chapter} onPlay={onPlay} onScore={onScore} />
      </section>
    </div>
  );
}
