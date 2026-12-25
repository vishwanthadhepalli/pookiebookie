import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { fetchFile } from "./api.js";
import ReadAlong from "./ReadAlong.jsx";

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

function Page({ page, places, marking, onSelect }) {
  const holder = useRef(null);
  const start = useRef(null);
  const [drag, setDrag] = useState(null);
  useEffect(() => { holder.current.prepend(page.element); return () => page.element.remove(); }, [page]);

  const point = (e) => {
    const r = holder.current.getBoundingClientRect();
    const clamp = (v) => Math.min(1, Math.max(0, v));
    return [clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height)];
  };
  const box = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
  const style = ([x1, y1, x2, y2]) => ({ left: `${x1 * 100}%`, top: `${y1 * 100}%`,
                                         width: `${(x2 - x1) * 100}%`, height: `${(y2 - y1) * 100}%` });
  const handlers = marking ? {
    onPointerDown: (e) => { e.currentTarget.setPointerCapture(e.pointerId); start.current = point(e); },
    onPointerMove: (e) => start.current && setDrag(box(start.current, point(e))),
    onPointerUp: (e) => {
      if (!start.current) return;
      const picked = box(start.current, point(e));
      start.current = null;
      // Ignore taps: a selection needs some size.
      if (picked[2] - picked[0] < 0.08 || picked[3] - picked[1] < 0.02) return setDrag(null);
      setDrag(picked);
      onSelect({ image: crop(page.element, picked), page: page.number, box: picked });
    },
    onPointerCancel: () => { start.current = null; setDrag(null); },
  } : {};

  return (
    <figure>
      <div className={"leaf" + (marking ? " marking" : "")} ref={holder} {...handlers}>
        {drag && <b style={style(drag)} />}
        {places.map(({ box: [x1, y1, x2, y2] }, i) => (
          <mark key={i} style={{ left: `${x1 * 100}%`, top: `${y1 * 100}%`,
                                 width: `${(x2 - x1) * 100}%`, height: `${(y2 - y1) * 100}%` }} />
        ))}
      </div>
      <figcaption>Page {page.number}</figcaption>
    </figure>
  );
}

export default function BookPart({ learningId, chapterId, lesson, onClose }) {
  const [pages, setPages] = useState(null);
  const [marking, setMarking] = useState(!lesson);
  const [picture, setPicture] = useState(null);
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
        <strong>📖 {lesson ? lesson.name : "Read along"}</strong>
        <button autoFocus onClick={onClose}>Close ✕</button>
      </div>
      <button className={"pen" + (marking ? " on" : "")} aria-pressed={marking} onClick={() => setMarking(!marking)}>
        {marking ? "✏️ Drag over any part to understand it" : "✏️ Highlight a part to understand it"}
      </button>
      <div className="pages" ref={body}>
        {error && <p className="status" role="alert">{error}</p>}
        {!pages && !error && <p className="status">Opening your book…</p>}
        {pages?.map((page) => (
          <Page key={page.number} page={page} marking={marking} onSelect={setPicture}
                places={lesson ? lesson.places.filter((p) => p.page === page.number) : []} />
        ))}
      </div>
      {picture && <ReadAlong key={picture.image} learningId={learningId} chapterId={chapterId} {...picture}
                            onClose={() => setPicture(null)} />}
    </div>,
    document.body,
  );
}
