import json, re, os, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from catalog import C, INTROS, LINKS, ICONS, FEATURED
from history import ERAS, H
SRC=os.environ.get("SRC","/mnt/user-data/uploads/오늘의교실_백업/")
OUT="/mnt/project-files/edu-archive/"
os.makedirs(OUT+"apps/_history",exist_ok=True)
D0=os.path.dirname(os.path.abspath(__file__))
shutil.copy(os.path.join(D0,"static/history-helper.js"),OUT+"apps/_history/history-helper.js")
THUMBS=os.environ.get("THUMBS")
if THUMBS:
    os.makedirs(OUT+"images/thumbs",exist_ok=True)
    for f in os.listdir(THUMBS): shutil.copy(os.path.join(THUMBS,f),OUT+"images/thumbs/"+f)
th=lambda slug: f"images/thumbs/{slug}.webp" if os.path.exists(OUT+f"images/thumbs/{slug}.webp") else None
HOME_BTN = '''
<!-- 오늘의 교실: 홈 버튼 -->
<a href="../index.html" id="oc-home" title="오늘의 교실 홈으로" style="position:fixed;left:12px;bottom:12px;z-index:2147483647;background:#fff;color:#3b2f2a;border:1px solid #e6dccf;border-radius:999px;padding:8px 14px;font:600 13px/1 system-ui,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.12)">🏠 오늘의 교실</a>
<style>@media print{#oc-home{display:none!important}}</style>
'''
HMAP={slug:(era,quiz) for slug,era,quiz in H}
TITLES={c[1]:c[4] for c in C}
HORDER=[slug for era,*_ in ERAS for slug,e,_q in H if e==era]
ERAINFO={e[0]:e for e in ERAS}
def hist_snippet(slug):
    era,quiz=HMAP[slug]; i=HORDER.index(slug)
    nb=lambda j: dict(url=f"{HORDER[j]}.html",title=TITLES[HORDER[j]]) if 0<=j<len(HORDER) else None
    d=dict(slug=slug,title=TITLES[slug],eraName=ERAINFO[era][1],eraIcon=ERAINFO[era][2],prev=nb(i-1),next=nb(i+1),quiz=quiz)
    return '\n<!-- 오늘의 교실: 역사 탐험관 도우미 -->\n<script>window.OC_HIST='+json.dumps(d,ensure_ascii=False)+';</script>\n<script src="_history/history-helper.js"></script>\n'
def fix(html, slug):
    html = html.replace("unpkg.com/lucide@latest","unpkg.com/lucide@0.460.0").replace("\ufffd","")
    if slug=="goryeo-culture":
        html=re.sub(r"\*\*(.+?)\*\*",r"<strong>\1</strong>",html)
    if slug=="o2-logo-songs":
        names=[]
        for n in re.findall(r'data-original-artist="([^"]+)"',html):
            if n not in names: names.append(n)
        for i,n in enumerate(names,1):
            html=html.replace(n,f"작곡가{i}")
    if 'rel="icon"' not in html and "</head>" in html.lower():   # 오늘의 교실 파비콘
        i=html.lower().find("</head>"); html=html[:i]+'<link rel="icon" href="../favicon.ico" sizes="48x48"><link rel="icon" href="../images/icons/favicon.svg" type="image/svg+xml">\n'+html[i:]
    add=HOME_BTN+(hist_snippet(slug) if slug in HMAP else "")
    if "</body>" in html:
        i=html.rfind("</body>"); html=html[:i]+add+html[i:]
    else: html+=add
    return html
items=[]
for src,slug,subj,sub,title,desc,note in C:
    h=open(SRC+src,encoding="utf-8").read()
    open(OUT+f"apps/{slug}.html","w",encoding="utf-8").write(fix(h,slug))
    items.append(dict(slug=slug,subject=subj,sub=sub,title=title,desc=desc,note=note,icon=ICONS.get(slug,'📘'),url=f"apps/{slug}.html",thumb=th(slug),era=HMAP[slug][0] if slug in HMAP else None))
intros={}
for src,slug,subj in INTROS:
    h=open(SRC+src,encoding="utf-8").read()
    open(OUT+f"apps/{slug}.html","w",encoding="utf-8").write(fix(h,slug))
    intros[subj]=f"apps/{slug}.html"
links=[dict(title=t,url=u,subject=s,desc=d,external=True,icon=ICONS.get(t,'🔗')) for t,u,s,d in LINKS]
D=os.path.dirname(os.path.abspath(__file__))
body=open(os.path.join(D,"index.body.html"),encoding="utf-8").read()
featured=[dict(slug=sl,title=t,url=u,icon=ic,desc=d,tag=tg,thumb=th(sl),external=True) for sl,t,u,ic,d,tg in FEATURED]
eras=[dict(key=k,name=n,icon=ic,span=sp) for k,n,ic,sp in ERAS]
history=[dict(slug=sl) for sl in HORDER]
ext_hist=[dict(slug="chosun-talk",title="조선 타임머신 톡",url="https://chosunchat.ai.studio/",icon="🏯",desc="조선 27대 임금님과 대화하며 실록 속 역사를 배워요.",era="joseon",thumb=th("chosun-talk"),external=True,sub="AI 대화")]
data=json.dumps(dict(items=items,intros=intros,links=links,featured=featured,eras=eras,history=HORDER,extHistory=ext_hist),ensure_ascii=False)
body=body.replace("/*DATA*/null",data)
open(OUT+"index.html","w",encoding="utf-8").write('<!doctype html>\n<html lang="ko">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'+body+'\n</html>\n')
open(os.path.join(D,"preview.html"),"w",encoding="utf-8").write(body)
print(len(items),len(intros),len(links))
