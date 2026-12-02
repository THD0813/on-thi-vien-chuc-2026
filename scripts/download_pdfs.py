#!/usr/bin/env python3
"""Download official PDFs from datafiles.chinhphu.vn and inspect text extractability."""

import os
import urllib.request
import fitz  # PyMuPDF

RAW_DIR = "/Users/truonghuudang/Work-Chung/on-thi-vien-chuc-2026/raw_pdfs"
os.makedirs(RAW_DIR, exist_ok=True)

DOCS = [
    ("01_Luat_Vien_chuc_129_2025_QH15.pdf", "https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/01/luat129-2025.pdf"),
    ("02_Luat_Giao_duc_43_2019_QH14.pdf", "https://datafiles.chinhphu.vn/cpp/files/vbpq/2019/07/43.signed.pdf"),
    ("03_Luat_Sua_doi_GD_123_2025_QH15.pdf", "https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/01/luat123-2025.pdf"),
    ("04_Luat_Nha_giao_73_2025_QH15.pdf", "https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/73-qh15.signed.pdf"),
    ("05_ND_93_2026_ND_CP.pdf", "https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/4/93-ndcp.signed.pdf"),
    ("06_ND_233_2026_ND_CP.pdf", "https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/6/233-ndcp.signed.pdf"),
    ("07_ND_234_2026_ND_CP.pdf", "https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/6/234-ndcp.signed.pdf"),
    ("08_ND_259_2026_ND_CP.pdf", "https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/7/259-ndcp.signed.pdf"),
    ("09_TT_15_2026_TT_BGDDT.pdf", "https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/4/15-bgddt.pdf"),
    ("09b_Dinh_chinh_TT_15_2026_TT_BGDDT.pdf", "https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/5/dinh-chinh-tt-15-bgddt.pdf"),
    ("10_TT_01_2023_TT_BGDDT.pdf", "https://datafiles.chinhphu.vn/cpp/files/vbpq/2023/01/01-bgd-dt.signed.pdf"),
    ("11_TT_03_2026_TT_BGDDT.pdf", "https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/01/03-bgddt.pdf"),
]

headers = {"User-Agent": "Mozilla/5.0"}

for fname, url in DOCS:
    out_path = os.path.join(RAW_DIR, fname)
    if not os.path.exists(out_path) or os.path.getsize(out_path) == 0:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = resp.read()
        with open(out_path, "wb") as f:
            f.write(data)
    size_kb = os.path.getsize(out_path) / 1024
    doc = fitz.open(out_path)
    total_chars = sum(len(page.get_text("text").strip()) for page in doc)
    print(f"{fname:42s} | {size_kb:7.1f} KB | {len(doc):3d} pages | {total_chars:7d} chars")

