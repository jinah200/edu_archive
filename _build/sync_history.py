"""원본 백업 없이 새 웹앱을 추가하거나 역사 탐험관 순서를 바꿨을 때 쓰는 스크립트.
- catalog.py에 있는 자료 중 index.html 목록(DATA.items)에 없는 것을 추가해요.
- history.py 순서대로 역사 탐험관 목록(DATA.history)을 다시 만들어요.
- 역사 웹앱마다 붙은 도우미(이전/다음·퀴즈)를 history.py 내용으로 새로 고쳐요.
- _build/src/ 에 원본이 있는 웹앱은 apps/ 파일을 원본 + 홈 버튼 + 도우미로 다시 만들어요.
사용법: 저장소 맨 위 폴더에서  python3 _build/sync_history.py"""
import os, re, json, sys
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(D)
sys.path.insert(0, D)
from catalog import C, ICONS
from history import ERAS, H

HOME_BTN = '''
<!-- 오늘의 교실: 홈 버튼 -->
<a href="../index.html" id="oc-home" title="오늘의 교실 홈으로" style="position:fixed;left:12px;bottom:12px;z-index:2147483647;background:#fff;color:#3b2f2a;border:1px solid #e6dccf;border-radius:999px;padding:8px 14px;font:600 13px/1 system-ui,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.12)">🏠 오늘의 교실</a>
<style>@media print{#oc-home{display:none!important}}</style>
'''
HMAP = {s: (e, q) for s, e, q in H}
TITLES = {c[1]: c[4] for c in C}
HORDER = [s for era, *_ in ERAS for s, e, _q in H if e == era]
ERAINFO = {e[0]: e for e in ERAS}

def snippet(slug):
    era, quiz = HMAP[slug]; i = HORDER.index(slug)
    nb = lambda j: dict(url=f"{HORDER[j]}.html", title=TITLES[HORDER[j]]) if 0 <= j < len(HORDER) else None
    d = dict(slug=slug, title=TITLES[slug], eraName=ERAINFO[era][1], eraIcon=ERAINFO[era][2], prev=nb(i-1), next=nb(i+1), quiz=quiz)
    return '\n<!-- 오늘의 교실: 역사 탐험관 도우미 -->\n<script>window.OC_HIST=' + json.dumps(d, ensure_ascii=False) + ';</script>\n<script src="_history/history-helper.js"></script>\n'

def insert_before_body(html, add):
    i = html.rfind("</body>")
    return html[:i] + add + html[i:] if i >= 0 else html + add

# 1) _build/src 원본이 있는 웹앱 다시 만들기
for slug in TITLES:
    src = os.path.join(D, "src", slug + ".html")
    if os.path.exists(src):
        h = open(src, encoding="utf-8").read()
        open(os.path.join(R, "apps", slug + ".html"), "w", encoding="utf-8").write(insert_before_body(h, HOME_BTN + (snippet(slug) if slug in HMAP else "")))

# 2) 역사 웹앱 도우미 새로 고치기
pat = re.compile(r'\n<!-- 오늘의 교실: 역사 탐험관 도우미 -->\n<script>window\.OC_HIST=.*?;</script>\n<script src="_history/history-helper.js"></script>\n', re.S)
for slug in HORDER:
    p = os.path.join(R, "apps", slug + ".html")
    h = open(p, encoding="utf-8").read()
    h2 = pat.sub(lambda m: snippet(slug), h) if pat.search(h) else insert_before_body(h, snippet(slug))
    if h2 != h: open(p, "w", encoding="utf-8").write(h2); print("도우미 고침:", slug)

# 3) index.html 목록 고치기
ip = os.path.join(R, "index.html")
idx = open(ip, encoding="utf-8").read()
m = re.search(r"^const DATA = (.*);$", idx, re.M)
data = json.loads(m.group(1))
have = {it["slug"] for it in data["items"]}
order = [c[1] for c in C]
for src, slug, subj, sub, title, desc, note in C:
    if slug in have: continue
    th = f"images/thumbs/{slug}.webp"
    data["items"].append(dict(slug=slug, subject=subj, sub=sub, title=title, desc=desc, note=note, icon=ICONS.get(slug, "📘"),
        url=f"apps/{slug}.html", thumb=th if os.path.exists(os.path.join(R, th)) else None, era=HMAP[slug][0] if slug in HMAP else None))
    print("목록에 추가:", slug)
data["items"].sort(key=lambda it: order.index(it["slug"]) if it["slug"] in order else len(order))
for it in data["items"]:
    th = f"images/thumbs/{it['slug']}.webp"
    if not it.get("thumb") and os.path.exists(os.path.join(R, th)): it["thumb"] = th
data["history"] = HORDER
new = "const DATA = " + json.dumps(data, ensure_ascii=False) + ";"
idx = idx[:m.start()] + new + idx[m.end():]
open(ip, "w", encoding="utf-8").write(idx)
print("index.html 고침: 역사 탐험", len(HORDER), "개, 자료", len(data["items"]), "개")
