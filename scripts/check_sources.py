import urllib.request
import re

docids = {
    "01_129_2025": "216510",
    "02_43_2019": "197310",
    "03_123_2025": "216504",
    "04_73_2025": "214559",
    "05_93_2026": "217499",
    "06_233_2026": "218616",
    "07_234_2026": "218615",
    "08_259_2026": "218783",
    "09_15_2026": "217678",
    "10_01_2023": "207270",
    "11_03_2026": "216876",
}

for name, did in docids.items():
    url = f"https://vanban.chinhphu.vn/?pageid=27160&docid={did}"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=15) as r:
        html = r.read().decode("utf-8", errors="ignore")
    has_dieu = len(re.findall(r"Điều\s+\d+\.", html))
    print(f"{name:15s} | html_len={len(html):7d} | dieu_matches={has_dieu:3d}")

