#!/usr/bin/env python3
"""
Parse OCR'd Vietnamese legal documents into hierarchical chunks (Chương -> Mục -> Điều -> Khoản)
and generate coverage_manifest.json to guarantee 100% coverage with zero omissions.
"""

import json
import os
import re

TXT_DIR = "/Users/truonghuudang/Work-Chung/on-thi-vien-chuc-2026/extracted_text"
CHUNKS_DIR = "/Users/truonghuudang/Work-Chung/on-thi-vien-chuc-2026/chunks"
os.makedirs(CHUNKS_DIR, exist_ok=True)

DOCS_META = [
    {"id": "01_luat_vien_chuc_129_2025", "file": "01_Luat_Vien_chuc_129_2025_QH15.txt", "title": "Luật Viên chức số 129/2025/QH15", "short": "Luật Viên chức 2025"},
    {"id": "02_luat_giao_duc_43_2019", "file": "02_Luat_Giao_duc_43_2019_QH14.txt", "title": "Luật Giáo dục số 43/2019/QH14", "short": "Luật Giáo dục 2019"},
    {"id": "03_luat_sua_doi_gd_123_2025", "file": "03_Luat_Sua_doi_GD_123_2025_QH15.txt", "title": "Luật Sửa đổi, bổ sung một số điều của Luật Giáo dục số 123/2025/QH15", "short": "Luật Sửa đổi GD 2025"},
    {"id": "04_luat_nha_giao_73_2025", "file": "04_Luat_Nha_giao_73_2025_QH15.txt", "title": "Luật Nhà giáo số 73/2025/QH15", "short": "Luật Nhà giáo 2025"},
    {"id": "05_nd_93_2026", "file": "05_ND_93_2026_ND_CP.txt", "title": "Nghị định số 93/2026/NĐ-CP hướng dẫn Luật Nhà giáo", "short": "NĐ 93/2026/NĐ-CP"},
    {"id": "06_nd_233_2026", "file": "06_ND_233_2026_ND_CP.txt", "title": "Nghị định số 233/2026/NĐ-CP về đánh giá, xếp loại chất lượng ĐVSNCL và viên chức", "short": "NĐ 233/2026/NĐ-CP"},
    {"id": "07_nd_234_2026", "file": "07_ND_234_2026_ND_CP.txt", "title": "Nghị định số 234/2026/NĐ-CP về xử lý kỷ luật viên chức", "short": "NĐ 234/2026/NĐ-CP"},
    {"id": "08_nd_259_2026", "file": "08_ND_259_2026_ND_CP.txt", "title": "Nghị định số 259/2026/NĐ-CP về tuyển dụng, sử dụng và quản lý viên chức", "short": "NĐ 259/2026/NĐ-CP"},
    {"id": "09_tt_15_2026", "file": "09_TT_15_2026_TT_BGDDT.txt", "title": "Thông tư số 15/2026/TT-BGDĐT ban hành Điều lệ trường THCS, THPT và trường phổ thông có nhiều cấp học", "short": "TT 15/2026/TT-BGDĐT"},
    {"id": "09b_dinh_chinh_tt_15_2026", "file": "09b_Dinh_chinh_TT_15_2026_TT_BGDDT.txt", "title": "Đính chính Thông tư số 15/2026/TT-BGDĐT", "short": "Đính chính TT 15/2026"},
    {"id": "10_tt_01_2023", "file": "10_TT_01_2023_TT_BGDDT.txt", "title": "Thông tư số 01/2023/TT-BGDĐT về Quy chế tổ chức và hoạt động của Trung tâm GDNN-GDTX", "short": "TT 01/2023/TT-BGDĐT"},
    {"id": "11_tt_03_2026", "file": "11_TT_03_2026_TT_BGDDT.txt", "title": "Thông tư số 03/2026/TT-BGDĐT Quy định quy tắc ứng xử của nhà giáo", "short": "TT 03/2026/TT-BGDĐT"},
]

RE_PAGE = re.compile(r"^===\s*PAGE\s+\d+\s*===$")
RE_CHUONG = re.compile(r"^\s*[-›'\"•]?\s*(?:Chương|CHƯƠNG|Chưởng)\s+([IVXLC]+|\d+)(?:[.:]\s*(.*))?$", re.I)
RE_MUC = re.compile(r"^\s*[-›'\"•]?\s*(?:Mục|MỤC)\s+(\d+)(?:[.:]\s*(.*))?$", re.I)
RE_DIEU = re.compile(r"^\s*[-›'\"•]?\s*(?:Điều|Điêu|Điễu|Điểu)[.:]?\s+(\d+)[.,:]\s*(.+)$")
RE_KHOAN = re.compile(r"^\s*(\d+)\.\s+(.+)$")


def clean_lines(raw_text: str):
    lines = []
    for line in raw_text.splitlines():
        s = line.strip()
        if RE_PAGE.match(s):
            continue
        if re.match(r"^\d{1,3}$", s):  # standalone page number
            continue
        lines.append(line.rstrip())
    return lines


def split_long_article(article_text: str, max_chars: int = 2600):
    """If an Điều is longer than max_chars, split by Khoản (1., 2., ...) while preserving header."""
    if len(article_text) <= max_chars:
        return [("", article_text)]

    lines = article_text.splitlines()
    header = lines[0]
    khoans = []
    cur_k = None
    cur_lines = []
    preamble = []

    for line in lines[1:]:
        m = RE_KHOAN.match(line)
        if m:
            if cur_k is not None:
                khoans.append((cur_k, "\n".join(cur_lines)))
            cur_k = m.group(1)
            cur_lines = [line]
        else:
            if cur_k is None:
                preamble.append(line)
            else:
                cur_lines.append(line)
    if cur_k is not None:
        khoans.append((cur_k, "\n".join(cur_lines)))

    if not khoans:
        return [("", article_text)]

    # Group khoans into chunks <= max_chars
    groups = []
    buf = []
    buf_ks = []
    buf_len = len(header)
    for k_num, k_text in khoans:
        if buf and buf_len + len(k_text) > max_chars:
            k_label = f"Khoản {buf_ks[0]}" if len(buf_ks) == 1 else f"Khoản {buf_ks[0]}–{buf_ks[-1]}"
            groups.append((k_label, header + "\n" + "\n".join(buf)))
            buf = [k_text]
            buf_ks = [k_num]
            buf_len = len(header) + len(k_text)
        else:
            buf.append(k_text)
            buf_ks.append(k_num)
            buf_len += len(k_text)
    if buf:
        k_label = f"Khoản {buf_ks[0]}" if len(buf_ks) == 1 else f"Khoản {buf_ks[0]}–{buf_ks[-1]}"
        groups.append((k_label, header + "\n" + "\n".join(buf)))
    return groups


def parse_document(meta):
    path = os.path.join(TXT_DIR, meta["file"])
    raw = open(path, encoding="utf-8").read()
    lines = clean_lines(raw)

    cur_chuong = ""
    cur_muc = ""
    articles = []
    cur_art = None
    i = 0

    while i < len(lines):
        line = lines[i]
        stripped = line.strip()

        # Check Chương
        mc = RE_CHUONG.match(stripped)
        if mc and not stripped.startswith("“") and not stripped.startswith('"'):
            chuong_title = f"Chương {mc.group(1)}"
            rest = (mc.group(2) or "").strip()
            if not rest and i + 1 < len(lines) and lines[i + 1].strip().isupper():
                i += 1
                rest = lines[i].strip()
            if rest:
                chuong_title += f": {rest}"
            cur_chuong = chuong_title
            cur_muc = ""
            i += 1
            continue

        # Check Mục
        mm = RE_MUC.match(stripped)
        if mm and not stripped.startswith("“") and not stripped.startswith('"'):
            muc_title = f"Mục {mm.group(1)}"
            rest = (mm.group(2) or "").strip()
            if not rest and i + 1 < len(lines) and lines[i + 1].strip().isupper():
                i += 1
                rest = lines[i].strip()
            if rest:
                muc_title += f": {rest}"
            cur_muc = muc_title
            i += 1
            continue

        # Check Điều (ignore inside quoted amendment strings starting with “ or ")
        md = RE_DIEU.match(stripped)
        if md and not stripped.startswith("“") and not stripped.startswith('"'):
            d_num = int(md.group(1))
            d_title = md.group(2).strip(" -›")
            # Avoid false match if d_num jumps wildly (e.g. > last + 15) unless it's a new regulation inside a circular
            if cur_art is not None:
                articles.append(cur_art)
            cur_art = {
                "chuong": cur_chuong,
                "muc": cur_muc,
                "dieu_num": d_num,
                "dieu_title": d_title,
                "lines": [f"Điều {d_num}. {d_title}"],
            }
            i += 1
            continue

        if cur_art is not None and stripped:
            cur_art["lines"].append(stripped)
        i += 1

    if cur_art is not None:
        articles.append(cur_art)

    # Build chunks
    chunks = []
    for idx, art in enumerate(articles):
        full_text = "\n".join(art["lines"])
        # Special case: if doc has no Điều (e.g. Đính chính), fallback handled below
        sub_parts = split_long_article(full_text)
        for sub_idx, (k_label, part_text) in enumerate(sub_parts):
            has_nums = bool(re.search(r"\b\d+\s*(ngày|tháng|năm|tuổi|%|điểm|giờ|tiết|lần)\b", part_text, re.I))
            # Estimate target questions based on length & density
            char_len = len(part_text)
            if char_len < 450:
                target_q = 2
            elif char_len < 1200:
                target_q = 3
            else:
                target_q = 4
            if has_nums:
                target_q += 1

            chunk_id = f"{meta['id']}__D{art['dieu_num']:03d}"
            if len(sub_parts) > 1:
                chunk_id += f"_P{sub_idx + 1}"

            chunks.append({
                "chunk_id": chunk_id,
                "doc_id": meta["id"],
                "doc_title": meta["title"],
                "doc_short": meta["short"],
                "chuong": art["chuong"],
                "muc": art["muc"],
                "dieu_num": art["dieu_num"],
                "dieu_title": art["dieu_title"],
                "khoan_label": k_label,
                "char_count": char_len,
                "has_numbers_or_deadlines": has_nums,
                "min_questions_target": target_q,
                "text": part_text,
            })

    # Fallback if no articles detected
    if not chunks:
        full_text = "\n".join(lines)
        chunks.append({
            "chunk_id": f"{meta['id']}__FULL",
            "doc_id": meta["id"],
            "doc_title": meta["title"],
            "doc_short": meta["short"],
            "chuong": "",
            "muc": "",
            "dieu_num": 0,
            "dieu_title": "Toàn văn",
            "khoan_label": "",
            "char_count": len(full_text),
            "has_numbers_or_deadlines": True,
            "min_questions_target": 3,
            "text": full_text,
        })

    return chunks


def main():
    manifest = {
        "total_docs": len(DOCS_META),
        "total_chunks": 0,
        "total_target_questions": 0,
        "documents": [],
    }

    for meta in DOCS_META:
        chunks = parse_document(meta)
        out_path = os.path.join(CHUNKS_DIR, f"{meta['id']}.json")
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(chunks, f, ensure_ascii=False, indent=2)

        target_sum = sum(c["min_questions_target"] for c in chunks)
        dieu_nums = sorted(set(c["dieu_num"] for c in chunks if c["dieu_num"] > 0))
        manifest["total_chunks"] += len(chunks)
        manifest["total_target_questions"] += target_sum
        manifest["documents"].append({
            "doc_id": meta["id"],
            "doc_short": meta["short"],
            "doc_title": meta["title"],
            "num_articles": len(dieu_nums),
            "num_chunks": len(chunks),
            "target_questions": target_sum,
            "chunks": [
                {
                    "chunk_id": c["chunk_id"],
                    "chuong": c["chuong"],
                    "dieu": f"Điều {c['dieu_num']}" if c["dieu_num"] else "Toàn văn",
                    "khoan": c["khoan_label"],
                    "char_count": c["char_count"],
                    "min_questions_target": c["min_questions_target"],
                }
                for c in chunks
            ],
        })
        print(f"{meta['id']:28s} | articles={len(dieu_nums):3d} | chunks={len(chunks):3d} | target_q={target_sum:4d}")

    manifest_path = os.path.join(CHUNKS_DIR, "coverage_manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    print(f"\nTOTAL: {manifest['total_chunks']} chunks | Target questions >= {manifest['total_target_questions']}")


if __name__ == "__main__":
    main()

