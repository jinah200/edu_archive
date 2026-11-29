/* 오늘의 교실 · 역사 탐험관 도우미
   역사 웹앱마다 붙는 작은 도구: 시대 표시, 이전/다음 시대 이동, 확인 퀴즈, 탐험 도장 */
(function () {
  var D = window.OC_HIST;
  if (!D) return;
  var KEY = "oc-stamps";
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  var css = "" +
    "#och-bar{position:fixed;right:max(12px,env(safe-area-inset-right,0px));bottom:max(12px,env(safe-area-inset-bottom,0px));z-index:2147483646;display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end;font:600 13px/1.2 'Jua','Gowun Dodum',system-ui,'Apple SD Gothic Neo','Malgun Gothic',sans-serif}" +
    "#och-bar a,#och-bar button{display:inline-flex;align-items:center;gap:4px;background:#fff;color:#3a3029;border:2px solid #efe4d4;border-radius:999px;padding:8px 12px;text-decoration:none;cursor:pointer;font:inherit;box-shadow:0 3px 0 #efe4d4}" +
    "#och-bar .era{padding:8px 12px;border-radius:999px;background:#2f5d4e;color:#f7f3e8;border-color:#2f5d4e;box-shadow:none;cursor:default}" +
    "#och-bar .quiz{background:#ffe58a;border-color:#e0b93a;box-shadow:0 3px 0 #e0b93a}" +
    "#och-bar .stamp{background:#ffe4ec;border-color:#e0587a;color:#c2375b;box-shadow:none}" +
    "#och-modal{position:fixed;inset:0;z-index:2147483647;background:rgba(30,25,20,.55);display:flex;align-items:center;justify-content:center;padding:16px}" +
    "#och-modal[hidden]{display:none}" +
    "#och-card{width:min(520px,100%);max-height:calc(100vh - 32px);overflow:auto;background:#fffaf0;color:#3a3029;border:10px solid #b98552;border-radius:22px;padding:22px;font-family:'Gowun Dodum',system-ui,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;line-height:1.5}" +
    "#och-card h2{margin:0 0 4px;font:400 24px/1.25 'Jua',system-ui,sans-serif}" +
    "#och-card .sub{margin:0 0 14px;color:#7d6f63;font-size:14px}" +
    "#och-card .q{font-size:18px;margin:10px 0}" +
    "#och-card .opts{display:grid;gap:8px}" +
    "#och-card .opt{text-align:left;font:inherit;font-size:16px;padding:10px 14px;border:2px solid #efe4d4;border-radius:14px;background:#fff;color:#3a3029;cursor:pointer}" +
    "#och-card .opt:hover{border-color:#e0b93a}" +
    "#och-card .opt.ok{background:#dcf5e8;border-color:#2e9a6a}" +
    "#och-card .opt.no{background:#ffe4ec;border-color:#e0587a}" +
    "#och-card .row{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:16px}" +
    "#och-card .btn{font:400 16px 'Jua',system-ui,sans-serif;padding:9px 16px;border-radius:999px;border:2px solid #2f5d4e;background:#2f5d4e;color:#fff;cursor:pointer}" +
    "#och-card .btn.ghost{background:#fff;color:#2f5d4e}" +
    "#och-card .dots{color:#7d6f63;font-size:14px}" +
    "#och-card .big{font-size:64px;text-align:center;margin:8px 0 0}" +
    "#och-card .seal{display:block;margin:10px auto;width:150px;height:150px;border-radius:50%;border:5px double #d33c3c;color:#d33c3c;font:400 24px/1.2 'Jua',sans-serif;display:flex;align-items:center;justify-content:center;text-align:center;transform:rotate(-12deg)}" +
    "@media print{#och-bar,#och-modal{display:none!important}}";
  if (!document.querySelector('link[href*="family=Jua"]')) {
    var fl = document.createElement("link"); fl.rel = "stylesheet";
    fl.href = "https://fonts.googleapis.com/css2?family=Jua&family=Gowun+Dodum&display=swap";
    document.head.appendChild(fl);
  }
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var stamps = load();
  var bar = document.createElement("div"); bar.id = "och-bar";
  var html = '<span class="era">' + esc(D.eraIcon + " " + D.eraName) + "</span>";
  if (D.prev) html += '<a href="' + esc(D.prev.url) + '" title="' + esc(D.prev.title) + '">← 이전</a>';
  if (D.next) html += '<a href="' + esc(D.next.url) + '" title="' + esc(D.next.title) + '">다음 →</a>';
  html += stamps[D.slug] ? '<button class="stamp" type="button" id="och-open">💮 도장 받음</button>' : '<button class="quiz" type="button" id="och-open">🎯 퀴즈 풀고 도장 받기</button>';
  bar.innerHTML = html;
  document.body.appendChild(bar);

  var modal = document.createElement("div"); modal.id = "och-modal"; modal.hidden = true;
  modal.innerHTML = '<div id="och-card" role="dialog" aria-modal="true" aria-label="확인 퀴즈"></div>';
  document.body.appendChild(modal);
  var card = modal.firstChild;
  modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) close(); });
  function close() { modal.hidden = true; }

  var i = 0, score = 0;
  function start() { i = 0; score = 0; modal.hidden = false; ask(); }
  function ask() {
    var q = D.quiz[i];
    card.innerHTML = "<h2>🎯 " + esc(D.title) + " 확인 퀴즈</h2>" +
      '<p class="sub">세 문제를 모두 맞히면 역사 탐험 여권에 도장을 찍어 줘요.</p>' +
      '<div class="q">Q' + (i + 1) + ". " + esc(q[0]) + "</div>" +
      '<div class="opts">' + q[1].map(function (o, k) { return '<button class="opt" type="button" data-k="' + k + '">' + esc(o) + "</button>"; }).join("") + "</div>" +
      '<div class="row"><span class="dots">' + (i + 1) + " / " + D.quiz.length + '</span><button class="btn ghost" type="button" id="och-x">닫기</button></div>';
    card.querySelector("#och-x").onclick = close;
    card.querySelectorAll(".opt").forEach(function (b) {
      b.onclick = function () {
        var k = +b.dataset.k, right = k === q[2];
        card.querySelectorAll(".opt").forEach(function (x) { x.disabled = true; if (+x.dataset.k === q[2]) x.classList.add("ok"); });
        if (!right) b.classList.add("no"); else score++;
        var row = card.querySelector(".row");
        row.innerHTML = '<span class="dots">' + (right ? "⭕ 정답이에요!" : "❌ 아쉬워요. 초록색이 정답이에요.") + '</span><button class="btn" type="button" id="och-n">' + (i < D.quiz.length - 1 ? "다음 문제" : "결과 보기") + "</button>";
        card.querySelector("#och-n").onclick = function () { i++; i < D.quiz.length ? ask() : result(); };
      };
    });
  }
  function result() {
    var all = score === D.quiz.length;
    if (all) { stamps = load(); stamps[D.slug] = Date.now(); save(stamps); }
    card.innerHTML = "<h2>" + (all ? "참 잘했어요!" : "조금만 더!") + "</h2>" +
      '<p class="sub">' + D.quiz.length + "문제 중 " + score + "문제를 맞혔어요.</p>" +
      (all ? '<div class="seal">참 잘했어요<br>' + esc(D.eraIcon) + "</div>" : '<p class="big">💪</p><p style="text-align:center">웹앱을 한 번 더 살펴보고 다시 도전해 봐요.</p>') +
      '<div class="row"><a class="btn ghost" href="../index.html#history" style="text-decoration:none">역사 탐험관으로</a>' +
      (all && D.next ? '<a class="btn" href="' + esc(D.next.url) + '" style="text-decoration:none">다음 탐험 →</a>' : '<button class="btn" type="button" id="och-r">다시 풀기</button>') + "</div>";
    var r = card.querySelector("#och-r"); if (r) r.onclick = start;
    if (all) { var o = document.getElementById("och-open"); o.className = "stamp"; o.textContent = "💮 도장 받음"; }
  }
  document.getElementById("och-open").onclick = start;
})();
