"""Sarvam Document AI: a PDF or page photo -> Markdown. Each request is an async job."""
import io
import re
import time
import zipfile

import httpx
from pypdf import PdfReader, PdfWriter

from server.llm import load_key

BASE = "https://api.sarvam.ai/doc-ai/v1/job"
TYPES = {"application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png"}
PAGES_PER_JOB, MAX_PAGES = 20, 60  # 20 is the API limit; 60 caps the cost of one upload
FINISHED = {"completed", "partially_completed", "failed", "rejected"}


def split_pdf(data: bytes) -> list[bytes]:
    pages = PdfReader(io.BytesIO(data)).pages
    if len(pages) > MAX_PAGES:
        raise ValueError(f"Over {MAX_PAGES} pages. Upload one chapter at a time.")
    if len(pages) <= PAGES_PER_JOB:
        return [data]
    parts = []
    for start in range(0, len(pages), PAGES_PER_JOB):
        writer, out = PdfWriter(), io.BytesIO()
        for page in pages[start:start + PAGES_PER_JOB]:
            writer.add_page(page)
        writer.write(out)
        parts.append(out.getvalue())
    return parts


def parse_one(client: httpx.Client, data: bytes, content_type: str, language: str) -> tuple[str, list]:
    job = client.post(f"{BASE}/parse", files={"file": (f"page.{TYPES[content_type]}", data, content_type)},
                      data={"language": language, "output_format": "md"})
    job.raise_for_status()
    job_id = job.json()["job_id"]
    deadline = time.time() + 300
    while True:
        status = client.get(f"{BASE}/{job_id}/status").raise_for_status().json()["status"]
        if status in FINISHED:
            break
        if time.time() > deadline:
            raise RuntimeError("Document AI took too long")
        time.sleep(3)
    if status not in ("completed", "partially_completed"):
        raise RuntimeError(f"Document AI job {status}")
    results = client.get(f"{BASE}/{job_id}/results").raise_for_status().json()
    blocks = [{"page": page["page_num"], "box": [round(v, 4) for v in block["bbox_norm"]],
               "text": block.get("text") or "", "tag": block.get("layout_tag") or ""}
              for doc in results["documents"] for page in doc["pages"]
              for block in sorted(page["blocks"], key=lambda b: b.get("reading_order") or 0)]
    url = client.get(f"{BASE}/{job_id}/download-url").raise_for_status().json()["url"]
    # The download link is pre-signed: don't send our key to it.
    archive = zipfile.ZipFile(io.BytesIO(httpx.get(url, timeout=60).raise_for_status().content))
    markdown = "\n".join(archive.read(n).decode() for n in sorted(archive.namelist()) if n.endswith(".md"))
    return markdown, blocks


def read_document(data: bytes, content_type: str, language: str) -> tuple[str, list]:
    """The chapter as Markdown, and its text blocks with page numbers and boxes (0 to 1)."""
    parts = split_pdf(data) if content_type == "application/pdf" else [data]
    with httpx.Client(headers={"api-subscription-key": load_key()}, timeout=60) as client:
        results = [parse_one(client, part, content_type, language) for part in parts]
    for i, (_, blocks) in enumerate(results):
        for block in blocks:
            block["page"] += i * PAGES_PER_JOB  # page numbers restart in each part
    text = "\n".join(markdown for markdown, _ in results)
    text = re.sub(r"data:image/[^)\"'\s]+", "", text)  # drop embedded pictures
    return text, [block for _, blocks in results for block in blocks]
