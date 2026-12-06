# 🌐 추천 사이트 서버 (Cloudflare 무료 서버)

오늘의 교실 사이트는 GitHub Pages(서버 없는 사이트)라서, 방문자가 올린 추천 사이트를 저장할 곳이 따로 필요해요.
그 저장소가 이 폴더의 `worker.js`예요. Cloudflare에 무료로 올려 두었어요.

- **누구나**: 사이트의 '➕ 추천 사이트 등록' → 적고 '등록하기'를 누르면 **바로** 모두에게 보여요. (선생님 승인 없음, 2026-12-06 Jina 결정)
- **똑지나쌤**: 같은 창 맨 아래 '🔑 똑지나쌤 화면 열기' → 열쇠 비밀번호 → 목록에서 어떤 사이트든 **지우기**. 🙋 표시는 방문자가 올린 것.
  선생님이 직접 등록한 것은 `data/shared-sites.json`에, 방문자가 올린 것은 이 서버(KV)에 저장되고, 사이트가 둘을 합쳐 보여 줘요.
- 선생님 확인은 따로 비밀번호를 만들지 않고, 선생님 브라우저에 있는 GitHub 열쇠로 해요. 서버는 열쇠를 저장하지 않아요.
- 장난 막기: 같은 곳(IP)에서 1시간에 5개, 전체 최대 300개, 이미 있는 주소는 다시 못 올림, 광고·도박·성인 낱말 거르기, 로봇용 숨은 칸, http(s) 주소만.
- 무료 한도: 하루 요청 10만 번, 저장 1천 번(등록 1건에 2번). 교실 사이트에는 충분해요.

## 코드를 고쳤을 때 (다시 올리기)
Cloudflare → **Workers & Pages** → `oc-inbox` → **Edit code** → 글을 모두 지우고(Ctrl+A → Delete)
[worker.js 파일](https://github.com/jinah200/edu_archive/blob/main/inbox-worker/worker.js)을 복사(Copy raw file)해 붙여 넣기 → **Deploy**.
주소 끝에 `/sites`를 붙여 열었을 때 `{"ok":true,"items":[...]}`가 보이면 새 코드가 들어간 거예요.

## 처음 한 번만: Cloudflare에 올리기 (약 10분)

> Cloudflare 화면은 가끔 메뉴 이름이 조금씩 바뀌어요. 비슷한 이름을 찾으면 돼요.

1. **가입**: https://dash.cloudflare.com/sign-up 에서 이메일로 무료 가입하고, 받은 메일의 인증 링크를 눌러요.
2. **보관함(KV) 만들기**: 왼쪽 메뉴 **Storage & databases → Workers KV** (또는 **KV**) → **Create instance**(또는 **Create namespace**) →
   이름에 `oc-inbox` → **Create**.
3. **서버(Worker) 만들기**: 왼쪽 메뉴 **Workers & Pages** → **Create application**(또는 **Create**) → **Start with Hello World!** →
   이름에 `oc-inbox` → **Deploy**.
4. **코드 붙여 넣기**: 다 만들어지면 **Edit code** → 왼쪽 `worker.js` 안의 글을 모두 지우고(Ctrl+A → Delete),
   [worker.js 파일](https://github.com/jinah200/edu_archive/blob/main/inbox-worker/worker.js)을 열어 오른쪽 위 **복사 버튼(Copy raw file)**으로 전부 복사해 붙여 넣어요 → 오른쪽 위 **Deploy**.
5. **보관함 연결**: 서버 화면으로 돌아가 **Bindings**(또는 **Settings → Bindings**) → **Add binding** → **KV namespace** →
   **Variable name**에 `INBOX`(대문자), 아래 칸에서 `oc-inbox` 고르기 → **Add binding**(또는 **Deploy**).
6. **확인**: 서버 화면에 보이는 주소(`https://oc-inbox.○○○.workers.dev`)를 눌러요.
   `{"ok":true,"service":"오늘의 교실 신청함"}` 이 보이면 성공! 이 주소를 Claude에게 알려 주세요.
   (`INBOX가 아직 연결되지 않았어요`가 보이면 5번을 다시 확인해요.)

신청함 주소: `https://oc-inbox.jinah200kr.workers.dev` (index.html의 `const INBOX`에 들어 있어요).
