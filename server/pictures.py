"""The pictures a student marked, cut out of their kept file, so a model that can see may look."""
import base64
import io
import logging
import threading

import pypdfium2
from PIL import Image

from server.figures import is_figure
from server.learnings import chapter_path, file_of, stored_blocks
from server.store import get_store

log = logging.getLogger(__name__)
MOST, SIDE = 2, 1000  # pictures sent with one question, and their longest side in pixels
_pdfium = threading.Lock()  # PDFium can't be used from two threads at once


def page_image(data: bytes, content_type: str, number: int) -> Image.Image:
    if content_type != "application/pdf":
        return Image.open(io.BytesIO(data))
    with _pdfium:
        pdf = pypdfium2.PdfDocument(data)
        try:
            page = pdf[number - 1]
            # Sharp enough to read labels, without drawing an outsized page at full size.
            scale = min(2.5, 2200 / max(page.get_size()))
            return page.render(scale=scale).to_pil()
        finally:
            pdf.close()


def cut(page: Image.Image, box: list) -> str:
    """One box of a page (0 to 1) as a JPEG data URL."""
    x0, y0, x1, y1 = (min(max(v, 0), 1) for v in box)
    part = page.crop((int(x0 * page.width), int(y0 * page.height), int(x1 * page.width), int(y1 * page.height)))
    if min(part.size) < 20:
        return ""
    part.thumbnail((SIDE, SIDE))
    sheet = Image.new("RGB", part.size, "white")  # JPEG has no see-through
    sheet.paste(part, mask=part.convert("RGBA").getchannel("A"))
    out = io.BytesIO()
    sheet.save(out, "JPEG", quality=85)
    return "data:image/jpeg;base64," + base64.b64encode(out.getvalue()).decode()


def marked_pictures(uid: str, learning_id: str, chapter_id: str, ids: list[int]) -> list[str]:
    """The marked diagrams and figures, or nothing: a picture that can't be cut never stops an answer."""
    blocks = stored_blocks(uid, learning_id, chapter_id)
    figures = [blocks[i] for i in sorted(set(ids)) if 0 <= i < len(blocks) and is_figure(blocks[i])][:MOST]
    if not figures:
        return []
    try:
        chapter = get_store().get(chapter_path(uid, learning_id, chapter_id))
        data = file_of(uid, chapter_id).read_bytes()
        made = [cut(page_image(data, chapter["type"], b["page"]), b["box"]) for b in figures]
    except Exception as error:
        log.warning("couldn't cut the marked pictures: %r", error)
        return []
    return [picture for picture in made if picture]
