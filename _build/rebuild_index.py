"""index.body.html(디자인·기능)만 고쳤을 때 index.html을 다시 만드는 스크립트.
원본 백업 파일 없이도, 지금 index.html 안의 자료 목록(DATA)을 그대로 살려서 새 디자인을 입혀요.
사용법: 저장소 맨 위 폴더에서  python3 _build/rebuild_index.py"""
import os, re
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
idx = open(os.path.join(R, "index.html"), encoding="utf-8").read()
m = re.search(r"^const DATA = (.*);$", idx, re.M)
assert m, "index.html에서 DATA를 찾지 못했어요"
body = open(os.path.join(R, "_build/index.body.html"), encoding="utf-8").read()
assert body.count("/*DATA*/null") == 1
body = body.replace("/*DATA*/null", m.group(1))
head = '<!doctype html>\n<html lang="ko">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
open(os.path.join(R, "index.html"), "w", encoding="utf-8").write(head + body + "\n</html>\n")
print("index.html 다시 만들었어요")
