#!/usr/bin/env python3
"""Audit question JSON files against coverage_manifest.json for 100% chunk coverage and schema validity."""

import json
import os
import sys

CHUNKS_DIR = "/Users/truonghuudang/Work-Chung/on-thi-vien-chuc-2026/chunks"
QUESTIONS_DIR = "/Users/truonghuudang/Work-Chung/on-thi-vien-chuc-2026/questions"
os.makedirs(QUESTIONS_DIR, exist_ok=True)


def audit_doc(doc_id: str):
    chunk_path = os.path.join(CHUNKS_DIR, f"{doc_id}.json")
    q_path = os.path.join(QUESTIONS_DIR, f"{doc_id}.json")
    if not os.path.exists(chunk_path):
        print(f"[ERR] Missing chunks file: {chunk_path}")
        return False

    chunks = json.load(open(chunk_path, encoding="utf-8"))
    if not os.path.exists(q_path):
        print(f"[MISSING] {doc_id}: 0 / {len(chunks)} chunks covered (file not created yet)")
        return False

    questions = json.load(open(q_path, encoding="utf-8"))
    by_chunk = {}
    errors = []
    seen_q = set()

    for idx, q in enumerate(questions):
        for req in ["id", "doc_id", "chunk_id", "source_ref", "question_type", "question", "options", "correct_index", "explanation"]:
            if req not in q:
                errors.append(f"Q#{idx} missing '{req}'")
        opts = q.get("options", [])
        if not isinstance(opts, list) or len(opts) != 4:
            errors.append(f"Q#{idx} ({q.get('id')}) options must have 4 items")
        ci = q.get("correct_index")
        if ci not in (0, 1, 2, 3):
            errors.append(f"Q#{idx} ({q.get('id')}) invalid correct_index={ci}")
        q_norm = q.get("question", "").strip().lower()
        if q_norm in seen_q:
            errors.append(f"Q#{idx} duplicate question: {q_norm[:60]}")
        seen_q.add(q_norm)
        cid = q.get("chunk_id")
        by_chunk[cid] = by_chunk.get(cid, 0) + 1

    uncovered = [c["chunk_id"] for c in chunks if by_chunk.get(c["chunk_id"], 0) == 0]
    under_target = [
        (c["chunk_id"], by_chunk.get(c["chunk_id"], 0), c["min_questions_target"])
        for c in chunks
        if by_chunk.get(c["chunk_id"], 0) < c["min_questions_target"]
    ]

    print(
        f"[AUDIT] {doc_id:28s} | Qs={len(questions):4d} | "
        f"Chunks covered={len(chunks) - len(uncovered)}/{len(chunks)} | "
        f"Uncovered={len(uncovered)} | UnderTarget={len(under_target)} | SchemaErrors={len(errors)}"
    )
    if uncovered:
        print("   Uncovered chunk_ids:", uncovered[:15])
    if errors:
        print("   First 5 errors:", errors[:5])
    return len(uncovered) == 0 and len(errors) == 0


def main():
    targets = sys.argv[1:]
    if not targets:
        manifest = json.load(open(os.path.join(CHUNKS_DIR, "coverage_manifest.json"), encoding="utf-8"))
        targets = [d["doc_id"] for d in manifest["documents"]]
    all_ok = True
    for doc_id in targets:
        ok = audit_doc(doc_id)
        all_ok = all_ok and ok
    sys.exit(0 if all_ok else 1)


if __name__ == "__main__":
    main()

