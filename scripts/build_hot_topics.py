#!/usr/bin/env python3
"""
Build the 'Nhóm Ưu tiên Trọng điểm (Xác suất thi cao nhất)' dataset
strictly grounded in 2026 active legal texts (excluding repealed provisions).
"""

import json
import os
import re

BASE = "/Users/truonghuudang/Work-Chung/on-thi-vien-chuc-2026"
WEB_DATA = os.path.join(BASE, "web", "public", "data")

GROUPS = [
    {
        "id": "nhom_1_nen_tang_ung_xu",
        "title": "1. Khái niệm, Quyền, Nghĩa vụ & Quy tắc ứng xử",
        "desc": "Khái niệm viên chức/nhà giáo, nguyên tắc nghề nghiệp, quyền & nghĩa vụ, hành vi bị nghiêm cấm, quy tắc ứng xử (Luật 129/2025, Luật 73/2025, TT 03/2026).",
        "target": 75,
        "docs": {"01_luat_vien_chuc_129_2025", "04_luat_nha_giao_73_2025", "02_luat_giao_duc_43_2019", "11_tt_03_2026"},
        "keywords": [
            "viên chức là", "khái niệm", "nguyên tắc", "nghĩa vụ", "quyền của", "nghiêm cấm",
            "không được làm", "ứng xử", "đạo đức", "danh dự", "nhân phẩm", "chuẩn nghề nghiệp",
            "vị trí việc làm", "hoạt động nghề nghiệp", "bảo vệ nhà giáo"
        ],
    },
    {
        "id": "nhom_2_tuyen_dung_hop_dong",
        "title": "2. Tuyển dụng, Hợp đồng làm việc & Chuyển tiếp bỏ tập sự",
        "desc": "Điều kiện dự tuyển, 2 vòng thi (50% qua vòng 1), ưu tiên cộng điểm, 2 loại hợp đồng làm việc, đơn phương chấm dứt & bỏ tập sự từ 01/07/2026 (NĐ 259/2026, Luật 129/2025).",
        "target": 85,
        "docs": {"08_nd_259_2026", "01_luat_vien_chuc_129_2025", "05_nd_93_2026"},
        "keywords": [
            "tuyển dụng", "dự tuyển", "tập sự", "hợp đồng làm việc",
            "xác định thời hạn", "không xác định thời hạn", "đơn phương chấm dứt",
            "thôi việc", "ưu tiên", "cộng điểm", "vòng 1", "vòng 2", "xét tuyển", "thi tuyển",
            "chức danh nghề nghiệp", "đủ 18 tuổi", "biệt phái", "luân chuyển", "thuyên chuyển"
        ],
    },
    {
        "id": "nhom_3_ky_luat_vien_chuc",
        "title": "3. Xử lý kỷ luật Viên chức & Nhà giáo",
        "desc": "4 hình thức kỷ luật (Khiển trách, Cảnh cáo, Cách chức, Buộc thôi việc), thời hiệu 05/10 năm, thời hạn 90/150 ngày, tình tiết tăng nặng/giảm nhẹ (Luật 129/2025, NĐ 234/2026).",
        "target": 80,
        "docs": {"07_nd_234_2026", "01_luat_vien_chuc_129_2025", "04_luat_nha_giao_73_2025"},
        "keywords": [
            "kỷ luật", "khiển trách", "cảnh cáo", "cách chức", "buộc thôi việc",
            "thời hiệu", "thời hạn xử lý", "90 ngày", "150 ngày", "05 năm", "10 năm",
            "tăng nặng", "giảm nhẹ", "chưa xem xét", "miễn xử lý", "hội đồng kỷ luật", "tạm đình chỉ"
        ],
    },
    {
        "id": "nhom_4_danh_gia_luong_nghi_huu",
        "title": "4. Đánh giá xếp loại, Tiền lương & Nghỉ hưu",
        "desc": "4 mức xếp loại, thang 100 điểm (Xuất sắc từ 90 điểm trở lên, NĐ 233/2026); lương nhà giáo xếp cao nhất hành chính sự nghiệp, nghỉ hưu sớm GVMN (Luật 73/2025).",
        "target": 75,
        "docs": {"06_nd_233_2026", "04_luat_nha_giao_73_2025", "05_nd_93_2026", "01_luat_vien_chuc_129_2025"},
        "keywords": [
            "đánh giá", "xếp loại", "hoàn thành xuất sắc", "hoàn thành tốt", "không hoàn thành",
            "thang điểm", "100 điểm", "90 điểm", "tiền lương", "bảng lương", "phụ cấp", "nghỉ hưu",
            "mầm non", "15 năm", "5 tuổi", "đãi ngộ", "thu hút", "khen thưởng"
        ],
    },
    {
        "id": "nhom_5_diem_moi_dieu_le_2026",
        "title": "5. Điểm mới Luật GD 2025 & Điều lệ trường học 2026",
        "desc": "Phổ cập 3–6 tuổi, bắt buộc THCS, bỏ bằng THCS, 1 bộ SGK, bỏ Hội đồng trường công lập, nhiệm vụ GV/Hiệu trưởng, hiệu lực 01/01 & 01/07/2026 (Luật 123/2025, TT 15/2026).",
        "target": 85,
        "docs": {"03_luat_sua_doi_gd_123_2025", "09_tt_15_2026", "09b_dinh_chinh_tt_15_2026", "02_luat_giao_duc_43_2019"},
        "keywords": [
            "sách giáo khoa", "bằng tốt nghiệp", "trung học cơ sở", "bắt buộc", "phổ cập",
            "3 đến 6", "hội đồng trường", "hiệu trưởng", "phó hiệu trưởng", "tổ chuyên môn",
            "chủ nhiệm", "sĩ số", "học phí", "01/01/2026", "01/07/2026", "hiệu lực",
            "trung học nghề", "văn bằng số", "trình độ chuẩn", "cử nhân", "độ tuổi"
        ],
    },
]

TYPE_WEIGHT = {
    "thoi_han": 18,
    "tham_quyen": 16,
    "dieu_kien": 15,
    "phu_dinh": 14,
    "tinh_huong": 12,
    "ghi_nho": 10,
}

DOC_WEIGHT = {
    "01_luat_vien_chuc_129_2025": 34,
    "04_luat_nha_giao_73_2025": 32,
    "03_luat_sua_doi_gd_123_2025": 32,
    "02_luat_giao_duc_43_2019": 26,
    "09_tt_15_2026": 12,
    "11_tt_03_2026": 12,
    "08_nd_259_2026": 6,
    "07_nd_234_2026": 6,
    "06_nd_233_2026": 6,
    "05_nd_93_2026": 5,
    "09b_dinh_chinh_tt_15_2026": 6,
    "10_tt_01_2023": 3,
}

# Soft per-document caps across the 400-question Priority set to keep ~65% Laws, ~25% Decrees, ~10% Circulars
DOC_CAPS = {
    "05_nd_93_2026": 8,
    "06_nd_233_2026": 10,
    "07_nd_234_2026": 18,
    "08_nd_259_2026": 16,
    "09_tt_15_2026": 22,
    "10_tt_01_2023": 0,
}

# Pinned chunks verified from Muse's 60-question benchmark across 7 exam-prep sets (mapped to 2026 laws)
PINNED_CHUNKS = {
    "01_luat_vien_chuc_129_2025__D001",
    "01_luat_vien_chuc_129_2025__D002",
    "01_luat_vien_chuc_129_2025__D022",
    "01_luat_vien_chuc_129_2025__D032",
    "01_luat_vien_chuc_129_2025__D035",
    "01_luat_vien_chuc_129_2025__D036",
    "02_luat_giao_duc_43_2019__D003",
    "02_luat_giao_duc_43_2019__D029",
    "02_luat_giao_duc_43_2019__D032",
    "02_luat_giao_duc_43_2019__D096",
    "02_luat_giao_duc_43_2019__D105",
    "05_nd_93_2026__D007_P1",
    "08_nd_259_2026__D012",
    "08_nd_259_2026__D051",
    "09_tt_15_2026__D018",
    "09_tt_15_2026__D038",
}


def score_question(q, group):
    q_prompt = q.get("question", "").lower()
    # Exclude questions testing repealed/outdated provisions of Law 43/2019 from the Priority set
    if q["doc_id"] == "02_luat_giao_duc_43_2019" and (
        "bị bãi bỏ" in q_prompt or "trước khi bị bãi bỏ" in q_prompt
    ):
        return -200

    text = (
        q_prompt
        + " "
        + q.get("explanation", "")
        + " "
        + q.get("source_ref", {}).get("quote", "")
    ).lower()

    # Down-rank generic implementation/boilerplate clauses unless they contain key effective dates
    if re.search(r"(trách nhiệm thi hành|tổ chức thực hiện|điều khoản chuyển tiếp)", text) and "01/01/2026" not in text and "01/07/2026" not in text:
        return -100

    score = DOC_WEIGHT.get(q["doc_id"], 5) + TYPE_WEIGHT.get(q.get("question_type", "ghi_nho"), 8)
    if q.get("chunk_id") in PINNED_CHUNKS:
        score += 50
    if q["doc_id"] in group["docs"]:
        score += 15

    kw_hits = sum(1 for kw in group["keywords"] if kw in text)
    if kw_hits == 0 and q.get("chunk_id") not in PINNED_CHUNKS:
        return -50
    score += min(kw_hits, 5) * 8

    if re.search(r"\b\d+\s*(ngày|tháng|năm|tuổi|%|điểm|lần|học sinh|mức)\b", text):
        score += 8
    return score


def main():
    manifest = json.load(open(os.path.join(WEB_DATA, "manifest.json"), encoding="utf-8"))
    all_questions = []
    for d in manifest["documents"]:
        qs = json.load(open(os.path.join(WEB_DATA, d["file"]), encoding="utf-8"))
        all_questions.extend(qs)

    used_ids = set()
    selected = []
    group_summaries = []
    doc_counts = {}

    for g in GROUPS:
        candidates = []
        for q in all_questions:
            if q["id"] in used_ids:
                continue
            sc = score_question(q, g)
            if sc > 0:
                candidates.append((sc, q))
        candidates.sort(key=lambda x: (-x[0], x[1]["id"]))
        chosen = []
        chunk_counts = {}
        for sc, q in candidates:
            did = q["doc_id"]
            if did in DOC_CAPS and doc_counts.get(did, 0) >= DOC_CAPS[did]:
                continue
            cid = q["chunk_id"]
            max_per_chunk = 5 if did in {"01_luat_vien_chuc_129_2025", "02_luat_giao_duc_43_2019", "03_luat_sua_doi_gd_123_2025", "04_luat_nha_giao_73_2025"} else 2
            if chunk_counts.get(cid, 0) >= max_per_chunk:
                continue
            chunk_counts[cid] = chunk_counts.get(cid, 0) + 1
            doc_counts[did] = doc_counts.get(did, 0) + 1
            q_copy = dict(q)
            q_copy["priority_group"] = g["id"]
            q_copy["priority_score"] = sc
            chosen.append(q_copy)
            used_ids.add(q["id"])
            if len(chosen) >= g["target"]:
                break

        selected.extend(chosen)
        group_summaries.append({
            "id": g["id"],
            "title": g["title"],
            "desc": g["desc"],
            "question_count": len(chosen),
        })
        print(f"{g['id']:32s} | selected={len(chosen):3d}")

    out_path = os.path.join(WEB_DATA, "priority_hot_topics.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(selected, f, ensure_ascii=False)

    manifest["priority"] = {
        "title": "Nhóm Ưu tiên Trọng điểm (Xác suất thi cao nhất)",
        "file": "priority_hot_topics.json",
        "total_questions": len(selected),
        "groups": group_summaries,
    }
    with open(os.path.join(WEB_DATA, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    # Verify zero repealed Law 43/2019 questions remain
    repealed_left = [q["id"] for q in selected if "bị bãi bỏ" in q["question"].lower()]
    print(f"\nTOTAL PRIORITY QUESTIONS: {len(selected)} | Repealed left: {len(repealed_left)}")


if __name__ == "__main__":
    main()
