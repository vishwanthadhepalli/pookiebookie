import { useEffect, useRef, useState } from "react";
import { api, fetchFile } from "./api.js";
import Bar, { count } from "./Bar.jsx";
import { crop, drawPages, Page, style } from "./BookPart.jsx";
import LessonMap from "./LessonMap.jsx";
import Play from "./Play.jsx";
import ReadAlong from "./ReadAlong.jsx";
import Reel from "./Reel.jsx";

const TOOLS = [["interact", "🎯", "LearnInteract"], ["cards", "📇", "Cards"], ["comic", "💬", "Comic"],
               ["video", "🎬", "Video"], ["reel", "🎞", "ReelLearn"]];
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
  const [interact, setInteract] = useState(false); // stays running while you look at other tools
  const [asked, setAsked] = useState(null); // the marked parts sent to be explained
  const [focus, setFocus] = useState(null); // what LearnInteract wants from the book
  const [error, setError] = useState("");
  const book = useRef(null);

  useEffect(() => {
    api(`${base}/blocks`).then(setBlocks).catch((e) => setError(e.message));
    fetchFile(`${base}/file`).then((blob) => drawPages(blob)).then(setPages).catch((e) => setError(e.message));
  }, []);

  // Keep the part being talked about in view.
  useEffect(() => {
    const spot = book.current.querySelector(".spot");
    if (!spot) return;
    const top = spot.getBoundingClientRect().top - book.current.getBoundingClientRect().top + book.current.scrollTop;
    book.current.scrollTo({ top: top - book.current.clientHeight / 3, behavior: "smooth" });
  }, [focus?.now, pages]);

  const mark = (ids, on) => setChosen((old) => {
    if (ids.every((id) => old.has(id) === on)) return old;
    const next = new Set(old);
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
    return next;
  });

  const marks = [...chosen].sort((a, b) => a - b);
  const stale = asked && marks.length > 0 && marks.join() !== asked.blocks.join();

  function useMarks() {
    const picked = blocks.filter((b) => chosen.has(b.id));
    const images = picked.slice(0, 4).map((b) => crop(pages?.find((p) => p.number === b.page)?.element, b.box));
    setAsked({ blocks: marks, images });
  }

  function open(id) {
    setTool(id);
    if (id === "interact") setInteract(true);
    if (FROM_MARKS.includes(id) && marks.length && pages) useMarks();
  }

  return (
    <div className="panes">
      <section className="pane pane-book" aria-label="Your book">
        <div className="pane-head">
          <button className={"pen" + (marking ? " on" : "")} aria-pressed={marking} onClick={() => setMarking(!marking)}>
            ✏️ {marking ? "SpotLearn is on: swipe or tap what you want" : "SpotLearn: mark what's hard"}
          </button>
          {chosen.size > 0 && <button onClick={() => setChosen(new Set())}>Clear {chosen.size}</button>}
        </div>
        <div className={"pages" + (focus?.cover ? " covered" : "")} ref={book}>
          {error && <p className="status" role="alert">{error}</p>}
          {!pages && !error && <p className="status">Opening your book…</p>}
          {pages?.map((page) => (
            <Page key={page.number} page={page} places={[]} marking={marking && !focus?.picks} chosen={chosen} onMark={mark}
                  blocks={blocks.filter((b) => b.page === page.number)}>
              {focus?.now?.page === page.number && !focus.picks && <span className="spot" style={style(focus.now.box)} />}
              {focus?.picks?.filter((b) => b.page === page.number).map((b) => (
                <button key={b.id} className="pick" style={style(b.box)} aria-label={b.text.slice(0, 80)}
                        onClick={() => focus.onPick(b.id)} />
              ))}
            </Page>
          ))}
        </div>
        {focus?.cover && <p className="cover-note">📝 Your book is covered during the check</p>}
      </section>

      <section className="pane pane-tools" aria-label="Learning tools">
        <div className="toolbar">
          {TOOLS.map(([id, icon, name]) => (
            <button key={id} className={"tool-" + id + (tool === id ? " on" : "")} aria-pressed={tool === id}
                    onClick={() => open(id)}>
              <span aria-hidden="true">{icon}</span>{name}
            </button>
          ))}
        </div>
        {!tool && <p className="status">Read your book, and pick a tool when you want help.</p>}
        {interact && (
          <div className="tool-body" hidden={tool !== "interact"}>
            <Play learningId={learningId} chapterId={chapter.id} active={tool === "interact"} onBook={setFocus}
                  onClose={() => { setInteract(false); setTool(null); }} />
          </div>
        )}
        {FROM_MARKS.includes(tool) && !asked && (
          <div className="tool-body">
            <p className="status">✏️ Mark a part in your book first. Then it's made here.</p>
            {marks.length > 0 && <button className="primary" onClick={useMarks}>Use my marks</button>}
          </div>
        )}
        {asked && (
          <div className="tool-body" hidden={!FROM_MARKS.includes(tool)}>
            {stale && FROM_MARKS.includes(tool) && <button className="primary" onClick={useMarks}>Use my new marks</button>}
            <ReadAlong key={asked.blocks.join()} learningId={learningId} chapterId={chapter.id} {...asked}
                       choice={FROM_MARKS.includes(tool) ? tool : null} />
          </div>
        )}
        {tool === "reel" && (
          <div className="tool-body">
            <Reel learningId={learningId} chapterId={chapter.id} onClose={() => setTool(null)} />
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
