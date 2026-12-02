#!/usr/bin/env python3
"""Validate global uniqueness and package all question JSONs + manifest.json into web/public/data/."""

import datetime
import json
import os
import shutil

BASE = "/Users/truonghuudang/Work-Chung/on-thi-vien-chuc-2026"
CHUNKS_DIR = os.path.join(BASE, "chunks")
QUESTIONS_DIR = os.path.join(BASE, "questions")
WEB_DATA_DIR = os.path.join(BASE, "web", "public", "data")
os.makedirs(WEB_DATA_DIR, exist_ok=True)

cov = json.load(open(os.path.join(CHUNKS_DIR, "coverage_manifest.json"), encoding="utf-8"))

manifest_docs = []
total_questions = 0
seen_ids = set()

for doc in cov["documents"]:
    doc_id = doc["doc_id"]
    q_path = os.path.join(QUESTIONS_DIR, f"{doc_id}.json")
    qs = json.load(open(q_path, encoding="utf-8"))

    # Ensure globally unique IDs and correct doc_id
    for idx, q in enumerate(qs):
        q["doc_id"] = doc_id
        qid = q["id"]
        if qid in seen_ids:
            qid = f"{doc_id[:2]}_{qid}_{idx}"
            q["id"] = qid
        seen_ids.add(qid)

    out_file = f"{doc_id}.json"
    with open(os.path.join(WEB_DATA_DIR, out_file), "w", encoding="utf-8") as f:
        json.dump(qs, f, ensure_ascii=False)

    total_questions += len(qs)
    manifest_docs.append({
        "doc_id": doc_id,
        "doc_short": doc["doc_short"],
        "doc_title": doc["doc_title"],
        "num_articles": doc["num_articles"],
        "num_chunks": doc["num_chunks"],
        "question_count": len(qs),
        "file": out_file,
    })

manifest = {
    "generated_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    "total_documents": len(manifest_docs),
    "total_questions": total_questions,
    "documents": manifest_docs,
}

with open(os.path.join(WEB_DATA_DIR, "manifest.json"), "w", encoding="utf-8") as f:
    json.dump(manifest, f, ensure_ascii=False, indent=2)

print(f"Packaged {len(manifest_docs)} documents, {total_questions} total questions into {WEB_DATA_DIR}")

