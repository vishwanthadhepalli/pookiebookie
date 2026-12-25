import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { fetchFile } from "./api.js";

// Draws the pages a lesson comes from: PDF pages onto canvases, a photo as it is.
async function drawPages(blob, numbers) {
  if (blob.type !== "application/pdf") {
    const image = new Image();
    image.src = URL.createObjectURL(blob);
    await image.decode();
    return [{ number: 1, element: image }];
  }
  const [pdfjs, worker] = await Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const pdf = await pdfjs.getDocument({ data: await blob.arrayBuffer() }).promise;
  return Promise.all(numbers.map(async (number) => {
    const page = await pdf.getPage(number);
    const viewport = page.getViewport({ scale: 2 });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvas, viewport }).promise;
    return { number, element: canvas };
  }));
}

function Page({ page, places }) {
  const holder = useRef(null);
  useEffect(() => { holder.current.prepend(page.element); return () => page.element.remove(); }, [page]);
  return (
    <figure>
      <div className="leaf" ref={holder}>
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
  const [error, setError] = useState("");
  const body = useRef(null);

  useEffect(() => {
    const numbers = [...new Set(lesson.places.map((p) => p.page))].sort((a, b) => a - b);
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
        <strong>📖 {lesson.name}</strong>
        <button autoFocus onClick={onClose}>Close ✕</button>
      </div>
      <div className="pages" ref={body}>
        {error && <p className="status" role="alert">{error}</p>}
        {!pages && !error && <p className="status">Opening your book…</p>}
        {pages?.map((page) => (
          <Page key={page.number} page={page} places={lesson.places.filter((p) => p.page === page.number)} />
        ))}
      </div>
    </div>,
    document.body,
  );
}
