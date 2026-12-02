#!/usr/bin/env python3
"""Parallel Vietnamese OCR for all scanned legal PDFs using PyMuPDF + Tesseract."""

import os
import subprocess
import concurrent.futures
import fitz

RAW_DIR = "/Users/truonghuudang/Work-Chung/on-thi-vien-chuc-2026/raw_pdfs"
OUT_DIR = "/Users/truonghuudang/Work-Chung/on-thi-vien-chuc-2026/extracted_text"
os.makedirs(OUT_DIR, exist_ok=True)


def ocr_single_page(args):
    pdf_path, page_idx = args
    doc = fitz.open(pdf_path)
    page = doc[page_idx]
    pix = page.get_pixmap(matrix=fitz.Matrix(2.5, 2.5), colorspace=fitz.csGRAY)
    res = subprocess.run(
        ["tesseract", "stdin", "stdout", "-l", "vie", "--psm", "3"],
        input=pix.tobytes("png"),
        capture_output=True,
    )
    text = res.stdout.decode("utf-8", errors="replace").strip()
    return page_idx, text


def process_pdf(fname):
    pdf_path = os.path.join(RAW_DIR, fname)
    txt_name = os.path.splitext(fname)[0] + ".txt"
    out_path = os.path.join(OUT_DIR, txt_name)
    if os.path.exists(out_path) and os.path.getsize(out_path) > 500:
        print(f"[SKIP] {txt_name} already exists")
        return

    doc = fitz.open(pdf_path)
    num_pages = len(doc)
    doc.close()

    tasks = [(pdf_path, i) for i in range(num_pages)]
    results = {}
    with concurrent.futures.ProcessPoolExecutor(max_workers=6) as ex:
        for page_idx, text in ex.map(ocr_single_page, tasks):
            results[page_idx] = text

    with open(out_path, "w", encoding="utf-8") as f:
        for i in range(num_pages):
            f.write(f"=== PAGE {i + 1} ===\n")
            f.write(results[i])
            f.write("\n\n")

    total_chars = sum(len(v) for v in results.values())
    print(f"[DONE] {txt_name:42s} | {num_pages:3d} pages | {total_chars:7d} chars", flush=True)


def main():
    files = sorted(f for f in os.listdir(RAW_DIR) if f.endswith(".pdf"))
    for f in files:
        process_pdf(f)


if __name__ == "__main__":
    main()

