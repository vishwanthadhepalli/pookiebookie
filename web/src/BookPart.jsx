import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { api, fetchFile } from "./api.js";
import ReadAlong from "./ReadAlong.jsx";
import Icon from "./Icon.jsx";
import Progress from "./Progress.jsx";

// Draws the pages a lesson comes from: PDF pages onto canvases, a photo as it is.
export async function drawPages(blob, numbers) {
  if (blob.type !== "application/pdf") {
    const image = new Image();
    image.src = URL.createObjectURL(blob);
    await image.decode();
    return [{ number: 1, element: image }];
  }
  const [pdfjs, worker] = await Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const pdf = await pdfjs.getDocument({ data: await blob.arrayBuffer() }).promise;
  const wanted = numbers || Array.from({ length: pdf.numPages }, (_, i) => i + 1);
  return Promise.all(wanted.map(async (number) => {
    const page = await pdf.getPage(number);
    const viewport = page.getViewport({ scale: 1.7 });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvas, viewport }).promise;
    return { number, element: canvas };
  }));
}

// Cuts the dragged rectangle (in 0 to 1 units) out of the page, small enough to send.
export function crop(element, [x1, y1, x2, y2]) {
  if (!element) return null;
  const width = element.naturalWidth || element.width, height = element.naturalHeight || element.height;
  const [sw, sh] = [(x2 - x1) * width, (y2 - y1) * height];
  const scale = Math.min(1, 1100 / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  canvas.width = sw * scale;
  canvas.height = sh * scale;
  const pen = canvas.getContext("2d");
  // JPEG has no see-through: without a white sheet, a transparent PNG turns black.
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(element, x1 * width, y1 * height, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

export const style = ([x1, y1, x2, y2]) => ({ left: `${x1 * 100}%`, top: `${y1 * 100}%`,
                                       width: `${(x2 - x1) * 100}%`, height: `${(y2 - y1) * 100}%` });
// With a little slack, so a swipe along the edge of a line still counts.
const inside = (x, y, [x1, y1, x2, y2]) => x >= x1 - 0.01 && x <= x2 + 0.01 && y >= y1 - 0.005 && y <= y2 + 0.005;

// Swipe across paragraphs and figures to mark them; tap one to add or remove it.
export function Page({ page, places, marking, blocks, chosen, onMark, hint, children }) {
  const holder = useRef(null);
  const stroke = useRef(null); // {last, moved, start} while a finger is down
  useEffect(() => { holder.current.prepend(page.element); return () => page.element.remove(); }, [page]);

  const point = (e) => {
    const r = holder.current.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  // The smallest block under a point, so a line inside a big box can be picked on its own.
  const at = ([x, y]) => blocks.filter((b) => inside(x, y, b.box))
    .sort((a, b) => (a.box[2] - a.box[0]) * (a.box[3] - a.box[1]) - (b.box[2] - b.box[0]) * (b.box[3] - b.box[1]))[0];

  const handlers = marking ? {
    onPointerDown: (e) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      const p = point(e);
      stroke.current = { start: p, last: p, moved: false };
    },
    onPointerMove: (e) => {
      const s = stroke.current;
      if (!s) return;
      const p = point(e);
      if (!s.moved && Math.hypot(p[0] - s.start[0], p[1] - s.start[1]) < 0.015) return;
      s.moved = true;
      // Sample between events, so a fast swipe doesn't skip a block.
      const steps = Math.ceil(Math.hypot(p[0] - s.last[0], p[1] - s.last[1]) / 0.01) || 1;
      const hit = [];
      for (let i = 0; i <= steps; i++) {
        const block = at([s.last[0] + (p[0] - s.last[0]) * i / steps, s.last[1] + (p[1] - s.last[1]) * i / steps]);
        if (block) hit.push(block.id);
      }
      s.last = p;
      if (hit.length) onMark(hit, true);
    },
    onPointerUp: () => {
      const s = stroke.current;
      stroke.current = null;
      const block = s && !s.moved && at(s.start);
      if (block) onMark([block.id], !chosen.has(block.id));
    },
    onPointerCancel: () => { stroke.current = null; },
  } : {
    // A tap always selects a section. A finger that scrolls doesn't count as a tap.
    onClick: onMark && ((e) => {
      const block = at(point(e));
      if (block) onMark([block.id], !chosen.has(block.id));
    }),
  };

  const all = blocks.length > 0 && blocks.every((b) => chosen.has(b.id));

  return (
    <figure>
      {onMark && blocks.length > 0 && (
        <button className={"whole" + (all ? " on" : "")} aria-pressed={all}
                onClick={() => onMark(blocks.map((b) => b.id), !all)}>
          <Icon name={all ? "check" : "book"} /> {all ? "Page" : "Select whole page"} {page.number}{all ? " selected" : ""}
        </button>
      )}
      <div className={"leaf" + (marking ? " marking" : "")} ref={holder} {...handlers}>
        {places.map(({ box }, i) => <mark key={i} style={style(box)} />)}
        {blocks.map((b) => (chosen.has(b.id) || marking)
          && <b key={b.id} className={chosen.has(b.id) ? "on" : ""} style={style(b.box)} />)}
        {hint && <span className="tap-here" style={style(hint.box)} aria-hidden="true"><i>👆</i></span>}
        {children}
      </div>
      <figcaption>Page {page.number}</figcaption>
    </figure>
  );
}

export default function BookPart({ learningId, chapterId, lesson, onClose }) {
  const [pages, setPages] = useState(null);
  const [marking, setMarking] = useState(!lesson);
  const [blocks, setBlocks] = useState([]);
  const [chosen, setChosen] = useState(new Set());
  const [asked, setAsked] = useState(null); // what was sent to be explained
  const mark = (ids, on) => setChosen((old) => {
    if (ids.every((id) => old.has(id) === on)) return old;
    const next = new Set(old);
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
    return next;
  });

  useEffect(() => {
    api(`/api/learnings/${learningId}/chapters/${chapterId}/blocks`).then(setBlocks)
      .catch((e) => setError(e.message));
  }, [learningId, chapterId]);

  function understand() {
    const picked = blocks.filter((b) => chosen.has(b.id));
    const images = picked.slice(0, 4).map((b) => crop(pages.find((p) => p.number === b.page)?.element, b.box));
    setAsked({ blocks: picked.map((b) => b.id), images });
  }
  const [error, setError] = useState("");
  const body = useRef(null);

  useEffect(() => {
    // Without a lesson, show the whole chapter.
    const numbers = lesson && [...new Set(lesson.places.map((p) => p.page))].sort((a, b) => a - b);
    fetchFile(`/api/learnings/${learningId}/chapters/${chapterId}/file`)
      .then((blob) => drawPages(blob, numbers))
      .then(setPages)
      .catch((e) => setError(e.message));
  }, [learningId, chapterId, lesson]);

  // Start at the first highlighted lines, not the top of the page.
  useEffect(() => {
    if (pages) body.current.querySelector("mark")?.scrollIntoView({ block: "center" });
  }, [pages]);

  // A portal, so no animated parent can trap the full-screen view.
  return createPortal(
    <div className="reader" role="dialog" aria-label="Book part" onClick={(e) => e.stopPropagation()}>
      <div className="top">
        <strong><Icon name="book" /> {lesson ? lesson.name : "Book"}</strong>
        <button autoFocus onClick={onClose}>Close <Icon name="close" /></button>
      </div>
      <button className={"pen" + (marking ? " on" : "")} aria-pressed={marking} onClick={() => setMarking(!marking)}>
        <Icon name="mark" /> {marking ? "Swipe or tap the parts you want · tap here to scroll" : "Highlight parts to understand them"}
      </button>
      <div className="pages" ref={body}>
        {error && <p className="status" role="alert">{error}</p>}
        {!pages && !error && <><p className="status">Opening your book…</p><Progress seconds={5} /></>}
        {pages?.map((page) => (
          <Page key={page.number} page={page} marking={marking} chosen={chosen} onMark={lesson && !marking ? undefined : mark}
                blocks={blocks.filter((b) => b.page === page.number)}
                places={lesson ? lesson.places.filter((p) => p.page === page.number) : []} />
        ))}
      </div>
      {chosen.size > 0 && (
        <div className="picked">
          <button onClick={() => setChosen(new Set())}>Clear</button>
          <button className="primary" onClick={understand}>
            Understand this · {chosen.size} {chosen.size === 1 ? "part" : "parts"}
          </button>
        </div>
      )}
      {asked && <ReadAlong key={asked.blocks.join()} learningId={learningId} chapterId={chapterId} {...asked}
                          onClose={() => setAsked(null)} />}
    </div>,
    document.body,
  );
}
