"""One-shot local parser. No file paths or network access required."""
import io
import sys
import logging
from pypdf import PdfReader

logging.disable(logging.CRITICAL)
try:
    data = sys.stdin.buffer.read(5 * 1024 * 1024 + 1)
    if len(data) > 5 * 1024 * 1024 or not data.startswith(b"%PDF-"):
        sys.exit(2)
    pdf = PdfReader(io.BytesIO(data), strict=True)
    if pdf.is_encrypted:
        sys.exit(3)
    if len(pdf.pages) > 10:
        sys.exit(4)
    parts = []
    for page in pdf.pages:
        parts.append(page.extract_text() or "")
        if sum(map(len, parts)) > 24000:
            sys.exit(5)
    text = "\n".join(parts).strip()
    if len(text) < 12:
        sys.exit(6)
    sys.stdout.buffer.write(text.encode("utf-8"))
except Exception:
    sys.exit(2)

