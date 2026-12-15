# 미니룸 랜딩 — 개발 설계

**근거 문서** [PRODUCT.md](../PRODUCT.md) 의 **"앞으로 → 미니룸 랜딩"** 절(그 안의 "방문자 카운터" 포함).
이 문서는 그 정의를 **어떻게 만들지**만 적습니다. 왜 그렇게 정했는지는 기획서에 있고,
둘이 어긋나 보이면 **기획서가 이깁니다.**

읽는 순서는 [CLAUDE.md](../../CLAUDE.md) → [DEVELOPMENT.md](../DEVELOPMENT.md) →
[PRODUCT.md](../PRODUCT.md) → 이 문서입니다.

시안은 디자인 캔버스의 세 화면(데스크톱 1440 · 태블릿 820 · 모바일 390)입니다. **데스크톱이
기준**이고 태블릿 · 모바일은 같은 내용을 좁은 화면에 맞춘 것입니다. 시안 파일의 형식(`<x-dc>`
마크업 + 인라인 `style` + `DCLogic` 스크립트)은 그대로 옮기지 않고, 아래 대응표대로 이 저장소의
관례로 다시 씁니다.

---

## 한 줄

**랜딩(`/`, `/en/`)을 서버 컴포넌트 한 벌(`Landing.tsx`)로 새로 쓰고, 손에 반응하는 두 칸만 작은
클라이언트 섬(`MiniRoomDemo` · `SignalPicker`)으로 둡니다.** 캐릭터 그림은 앱 쪽의 새 촬영 화면
(`landing-studio`)이 glb 를 찍어 `apps/web/public/assets/miniroom/` 에 씁니다. 스타일시트는 새
랜딩(`miniroom.css`)과 옛 모습(`classic.css`)으로 갈라, 받기 페이지는 옛 것만 읽습니다.

```
   glb 5종 ──(npm run landing-images)──▶ landing-studio (Electron 숨긴 창)
                                            │  정지 그림 17장 · 스프라이트 2장 (WebP)
                                            ▼
   apps/web/public/assets/miniroom/*.webp ◀─┘      sources.json (glb sha256) ─▶ 테스트가 낡음을 잡음

   /  ·  /en/   ── page.tsx ── import miniroom.css ── <Landing copy>   (서버)
                                                       ├─ <MiniRoomDemo>   (client, 고양이 누르기)
                                                       ├─ <SignalPicker>   (client, 몸짓 고르기)
                                                       ├─ <VisitCounter strings>  (client, 세고 보여 줌)
                                                       └─ <DownloadButtons>       (client, 히어로 받기 단추)

   /download/ · /en/download/ ── page.tsx ── import classic.css + pretendard.css ── <DownloadPage>
                                                       └─ <VisitCounter />  (strings 없음 = 세기만)
```

---

## 지금 어떻게 되어 있나

- `app/(ko)/layout.tsx` · `app/(en)/layout.tsx` 가 `globals.css` 와 `pretendard.css` 를 둘 다 읽습니다.
  그래서 랜딩과 받기 페이지가 **같은 스타일시트**를 씁니다. 받기 페이지는 `SiteHeader` · `SiteFooter` ·
  `PeekMark` 와 `globals.css` 의 토큰 · `.btn` · `.site-header` · `footer` · "받기 화면" 절을 씁니다.
- `globals.css` 는 `style-src 'self'` 아래에 있고 **인라인 스타일을 하나도 쓰지 않습니다.** CSP 가
  `style-src 'self'` 라서 HTML 의 `style="..."` 속성은 **오류 없이 무시됩니다.** 시안은 거의 전부가
  인라인 `style` 이므로 이 점이 가장 큰 함정입니다(아래 6절).
- 히어로 데모는 `<video>` 영상이고(`demo-ko.*` · `demo-en.*`), 몸짓 고르기는 숨긴 라디오 + `:checked ~`
  입니다. 클라이언트 컴포넌트는 `DownloadButtons` 하나만 붙어 있고, `VisitCounter` 는 만들어져
  있지만 **아무 데도 달려 있지 않습니다**(커밋 71b66d2).
- 제목 글꼴은 `lib/fonts.ts` 의 `displayFont`(학교안심 둥근미소, `RootHtml` 이 `<html>` 에 변수를 붙임),
  본문은 `pretendard.css` 입니다.
- `scripts/check-site.js` 가 네 페이지(`/` · `/en/` · `/download/` · `/en/download/`)를 띄워 참조 파일 ·
  주소 · JSON-LD(7종) · hreflang · sitemap · CSP · JS 예산(gzip 190KB) · 어드민 없음 · 방문자 API 를 봅니다.
- README 가 운영 주소의 `/assets/friend-cat.webp` · `characters.webp` · `team-window.webp` 를 그림으로
  겁니다. `lib/jsonld.ts` 의 `screenshot` 도 `team-window.webp` · `characters.webp` 를 가리킵니다.
- 앱 쪽에는 glb 를 숨긴 Electron 창에서 찍어 WebP 로 쓰는 선례가 있습니다 —
  `scripts/make-thumbnails.js` + `src/renderer/thumbnail-studio/` + `test/thumbnails.test.ts`(glb sha256).
- glb 동작 길이: `poke` 1.2초, `dance` 0.8333초. 시안의 스프라이트(고양이 6×6=36칸, 강아지 5×5=25칸)는
  **둘 다 30fps 로 그 동작을 한 바퀴 찍은 것**과 정확히 맞습니다.

---

## 결정 요약

| 무엇 | 정한 것 | 왜 |
|---|---|---|
| 움직이는 장면 | **스프라이트 시트 + CSS `steps()`** (시안의 방식 그대로) | 웹에서 three.js + glb(각 ~3MB)를 돌리면 첫 화면이 무겁다. 영상은 투명 배경이 브라우저마다 갈려(사파리는 HEVC 알파) 방 그림 위에 얹기 어렵다 |
| 손에 반응하는 칸 | **작은 클라이언트 섬 둘** (`MiniRoomDemo` · `SignalPicker`). `Landing` 자체는 서버 컴포넌트 | React 런타임은 `DownloadButtons` 때문에 이미 실려 있어 섬 둘의 몫은 몇 KB 다. CSS 꼼수로 "누를 때마다 다시 재생" 을 만들려면 숨은 라디오를 번갈아 엮어야 하고 진짜 버튼이 아니라 키보드 · 낭독기에 어색하다 |
| JS 예산 | **190KB 그대로** | 늘릴 이유가 없다. 넘으면 섬을 줄인다 |
| 캐릭터 그림 | **새 촬영 화면으로 glb 를 찍는다** (`npm run landing-images`) | 기획서 결정. 시안 그림은 판다 UV 수정(2026-12-09) 전에 찍힌 것이다. 썸네일과 같은 방식이라 glb 를 고치면 테스트가 다시 찍으라고 알린다 |
| 글꼴 | **Galmuri11 Bold 한 벌**이 제목 · 본문을 모두 칠한다. 파일을 저장소에 넣는다(npm 의존성 아님) | 시안이 페이지 전체를 이 글꼴 700 으로 칠한다. 166,632B 로 지금의 학교안심(212KB) + Pretendard(~350KB)보다 가볍다 |
| 받기 페이지 | **옛 모습 그대로.** 스타일시트를 페이지 단위로 갈라 받기 페이지는 `classic.css` 만 읽는다 | 받기 페이지의 새 디자인은 범위 밖(기획서) |
| 다크 모드 | **새 랜딩은 밝은 모드 한 벌** (`color-scheme: light`) | 시안에 어두운 모습이 없다. 받기 페이지는 지금처럼 바뀐다 |
| 머리줄 "다운로드" | **받기 페이지(`/download/`)로** 간다. 탭의 "다운로드" 는 `#download` 칸으로 | 지금 랜딩과 같은 짝. 시안의 `#download` 연결은 시안 안에서 갈 곳이 없어서 그런 것 |
| 히어로 받기 단추 | **지금처럼 똑똑한 받기**(`RELEASES_LATEST` + `DownloadButtons`) | |
| 마지막 칸 받기 단추 | **받기 페이지로** (지금 랜딩과 같다) | |
| 미니룸 두 칸 | 이름표 **"내 화면" · "친구 화면"**, 칸 제목도 **"내 화면 · 친구 화면"** | 기획서 낱말 표. 시안의 "내 PC · 친구 PC" 와 "내 방 · 친구 방" 둘 다 쓰지 않는다 |

---

## 1. 파일 배치

### 1.1 라우트와 스타일시트

App Router 는 전역 CSS 를 **페이지 파일에서도** 읽을 수 있습니다. 페이지끼리는 전부 보통 링크로
오가므로(클라이언트 이동 없음) 한 페이지에 두 스타일시트가 섞일 일이 없습니다.

| 파일 | 바뀌는 것 |
|---|---|
| `app/(ko)/layout.tsx` · `app/(en)/layout.tsx` | `globals.css` · `pretendard.css` import 를 **지운다.** `viewport.themeColor` 는 받기 페이지 몫으로 남긴다 |
| `app/(ko)/page.tsx` · `app/(en)/en/page.tsx` | `import '../miniroom.css'`(영어는 `'../../miniroom.css'`). `export const viewport = { themeColor: '#d6ecf8' }` 로 레이아웃 것을 덮는다 |
| `app/(ko)/download/page.tsx` · `app/(en)/en/download/page.tsx` | `import` 로 `classic.css` 와 `pretendard.css` 를 읽는다 |
| `app/globals.css` → **`app/classic.css`** (`git mv`) | 랜딩 전용 절(히어로 · 데모 · 말 걸기 · 몸짓 · 다섯 친구 · 시작하기 · 방 규칙 · 처음 열 때 · 궁금한 것 · 마지막 받기 칸, `.signal-input`)을 **지운다.** 토큰 · 바탕 · 단추 · 윗줄 · 꼬리말 · 받기 화면 절만 남긴다. 머리 주석을 "받기 페이지의 옛 모습. 받기 페이지를 새 디자인으로 바꾸면 통째로 지운다" 로 고친다 |
| **`app/miniroom.css`** (새로) | 새 랜딩의 전부. 아래 6절 |

받기 페이지가 **눈으로 보기에 한 픽셀도 바뀌지 않아야** 합니다. 지우는 절이 받기 페이지에서도 쓰이는
선택자를 품고 있지 않은지(`main > section` 의 폭 규칙처럼 공유되는 줄) 하나씩 확인하고, 공유 줄은
`.download-main` 만 남기는 식으로 좁힙니다. 확인은 13절.

### 1.2 컴포넌트

| 파일 | 무엇 |
|---|---|
| `components/Landing.tsx` | **통째로 새로 쓴다.** 서버 컴포넌트. 머리줄 · 미니룸 틀 · 탭 · 왼쪽 프로필 칸 · 카드 아홉 장 · 꼬리말. 머리줄과 꼬리말은 이 파일 안의 함수로 둔다(받기 페이지와 나누지 않는다) |
| `components/MiniRoomDemo.tsx` (새로, `'use client'`) | 미니룸 두 칸과 고양이 누르기 (3절) |
| `components/SignalPicker.tsx` (새로, `'use client'`) | 몸짓 다섯 고르기와 무대 그림 (3절) |
| `components/SiteHeader.tsx` | **받기 페이지 전용**으로 줄인다. 랜딩만 넘기던 `sections` · `downloadHref` prop 과 그 분기를 지운다. 머리 주석에서 "랜딩과 `/download` 가 함께 쓴다" 를 고친다 |
| `components/SiteFooter.tsx` | 받기 페이지 전용으로 남긴다(모양 그대로). 주석만 고친다. 새 랜딩 꼬리말은 `Landing.tsx` 안에 (시안: 오른쪽 정렬 GitHub · 릴리스 글자 링크, 아이콘 없음) |
| `components/DownloadPage.tsx` | `Chrome` 안에 `<VisitCounter />` (strings 없이) 를 단다 — 목록 화면과 폰 안내 화면 둘 다 |
| `components/VisitCounter.tsx` | "아직 어디에도 달려 있지 않다" 문단을 지우고 어디에 달렸는지 적는다. 동작은 그대로 |
| `components/DownloadButtons.tsx` | 글자를 바꿀 때 `[data-hero-download-label]` 이 있으면 그 안만 바꾼다 (10.3절) |
| `components/PeekMark.tsx` | 그대로. 새 랜딩 로고도 이것을 쓰고 색 변수만 `miniroom.css` 에서 덮는다 (6절) |
| `components/RootHtml.tsx` | 그대로 (`displayFont.variable` 은 받기 페이지 몫. 랜딩에서는 아무 요소도 그 변수를 쓰지 않으므로 글꼴을 받지 않는다) |

### 1.3 앱 쪽 촬영 도구 (4절)

| 파일 | 무엇 |
|---|---|
| `apps/desktop/src/renderer/landing-studio/index.html` · `studio.ts` (새로) | glb 를 찍는 화면 |
| `apps/desktop/src/renderer/landing-studio/sources.json` (산출물, 커밋) | 찍을 때 쓴 glb sha256 과 스프라이트 칸 수 |
| `apps/desktop/scripts/make-landing-images.js` (새로) | 숨긴 창을 띄워 결과를 받아 `apps/web/public/assets/miniroom/` 에 쓴다 |
| `apps/desktop/test/landing-images.test.ts` (새로) | 그림이 있는지, 지금 glb 로 찍은 것인지 |
| `apps/desktop/vite.config.mts` | `input` 에 `landingStudio: renderer('landing-studio', 'index.html')`, 39행 주석의 목록에도 더한다 |
| `apps/desktop/package.json` | `scripts.landing-images` = `npm run ensure-electron && npm run build && electron scripts/make-landing-images.js`. `build.files` 에 `"!dist-renderer/landing-studio/**"` |
| 루트 `package.json` | `"landing-images": "npm run landing-images -w simsim-friends"` |

`.oxlintrc.json` 의 overrides 는 이미 `apps/desktop/src/renderer/**` 를 덮으므로 새 줄이 필요 없습니다.
(혹시 `scripts/` 가 따로 잡혀 있으면 `make-thumbnails.js` 와 같은 자리에 둔 것이라 그대로 따라간다.)

---

## 2. 시안 → 마크업 대응표

데스크톱 시안의 순서 그대로입니다. 섹션 `id` 는 탭과 안쪽 링크가 씁니다.

| 순서 | 시안 | 마크업 | 사전 열쇠 |
|---|---|---|---|
| 0 | 건너뛰기 링크 (시안에 없음, 지금 랜딩에 있음) | `<a class="skip" href="#main">` 유지 | `skipToContent` |
| 1 | 머리줄: 로고 · TODAY\|TOTAL · EN · 다운로드 | `<header class="mr-header">` — `PeekMark` + `BRAND`, `<VisitCounter strings={copy.visits} />`, 언어 링크(`copy.other`), 받기 페이지 링크 | `nav.download`, `visits` |
| 2 | 미니룸 틀(하늘색 판, 흰 점선 테두리 + 바깥 외곽선) | `<div class="mr-frame">` 가 왼쪽 칸 + 오른쪽 열 + 탭을 담는다 | |
| 3 | 탭(데스크톱: 틀 오른쪽 밖에 세로, 태블릿 · 모바일: 틀 맨 위 가로 스크롤) | `<nav class="mr-tabs" aria-label=…>` **한 벌**. 다섯 링크 `#room` `#signals` `#friends` `#start` `#download`, 색은 차례로 peach · green · pink · yellow · sky | `nav.tabsLabel`, `nav.room` … `nav.download` |
| 4 | 왼쪽 프로필 칸(`aside`) | 프로필 그림 + 인사 표시 SVG, `h1` 두 줄(작은 줄 + 큰 줄, 큰 줄 앞 낱말 강조색), 한 줄 설명, 점 목록 네 줄, 받기 상자(한 줄 + 큰 받기 단추 + 경고 한 줄과 넘기는 법 링크 `#install`) | `profile.alt`, `hero.*` |
| 5 | `#room` 내 PC · 친구 PC | `<section id="room">` 제목 + "어떻게 시작해요?"(`#start`) + `<MiniRoomDemo>` + 아래 "캐릭터 소개" 동그라미 다섯 | `room.*`, `friends.items` |
| 6 | "지금 뭐해?" 칸 | 지운 말풍선 넷(`aria-hidden`) + 굵은 한 줄 + 설명 | `quiet.*` |
| 7 | `#signals` 몸짓 다섯 | 제목 · 설명 + `<SignalPicker>` | `signals.*` |
| 8 | `#friends` 캐릭터 소개 | 선반 다섯 칸(벽지 + 바닥 판 위 그림 + 이름 · 성격). 모바일은 가로 스크롤 | `friends.*` |
| 9 | `#start` 시작하기 세 단계 | `<ol>` 세 칸. 둘째 칸에 초대코드 표, 셋째 칸에 멤버 목록 모형(`role="img"` + `aria-label`) | `start.*` |
| 10 | 이 방의 규칙 | `<dl>` 네 줄 — 5명 · 3개 · 뮤트(재우기, 자는 강아지 그림 + Z 그림) · 바탕화면 위에 떠 있어요 | `rules.*` |
| 11 | `#install` 처음 설치할 때 | macOS · Windows 두 단. 단계는 지금처럼 `Step` 조각(구조화 데이터와 같은 원본). `id="guide-macos"` · `id="guide-windows"` 유지(HowTo 의 url 이 가리킨다) | `install.*` |
| 12 | FAQ | `<details>` 여섯. 더하기 표시는 막대 둘(시안 그대로), 펴면 세로 막대가 사라진다 | `faq.*` |
| 13 | `#download` 마지막 받기 칸 | 큰 제목 두 줄 + 받기 페이지 단추 + 두 줄 설명 + 오른쪽 판 위에 앙탈 · 하트 · 폴짝 그림 셋(`aria-hidden`) | `final.*` |
| 14 | 꼬리말 | GitHub · 릴리스 (오른쪽 정렬, 회색 글자) | `footer.*` |

마지막 칸 단추의 시안 연결(`#top`)과 히어로 단추의 연결(`#download`)은 시안 안의 자리표시입니다.
위 결정 요약 표대로 잇습니다.

---

## 3. 손에 반응하는 두 칸

### 3.1 `MiniRoomDemo` — 고양이 누르기

**서버가 그린 첫 HTML 은 가만히 있는 장면(idle)이어야 합니다.** 스크립트가 늦거나 실패해도 두 방과
고양이 · 강아지 정지 그림, "동물 캐릭터를 눌러 보세요!" 말풍선이 그대로 보입니다(누르면 아무 일도
없을 뿐).

상태는 둘입니다.

```ts
const [run, setRun] = useState(0)        // 누른 횟수. 스프라이트 요소의 key 로 써서 누를 때마다 새로 붙인다
const [playing, setPlaying] = useState(false)
```

- 고양이는 진짜 `<button type="button">` 이고 `aria-label` 은 사전의 `room.pokeLabel`("내 고양이를 톡 누르기").
- 누르면 `setRun(n => n + 1); setPlaying(true)` 하고, 앞 타이머를 지운 뒤 **3430ms** 뒤에
  `setPlaying(false)`. 시안의 `t1`(30ms 뒤 켜기)은 같은 요소를 다시 붙이려는 꼼수였는데, `key={run}` 이
  같은 일을 하므로 필요 없습니다. 언마운트 때 타이머를 지웁니다.
- `playing` 일 때만 그리는 것 — 고양이 스프라이트 · 정지 그림 숨김(`mr-hide-cat`), 강아지 스프라이트 ·
  정지 그림 숨김(`mr-hide-dog`), 음표 둘, "방금 내가 콕!" 칩, 날아가는 공(`mr-sx` > `mr-sy`).
  모두 `key={run}` 을 단 한 묶음(`<Fragment key={run}>`) 안에 둡니다.
- `!playing` 일 때만 그리는 것 — 말풍선 "동물 캐릭터를 눌러 보세요!".
- 시간 맞춤은 **시안의 키프레임을 그대로** 옮깁니다(`ss-` 접두어만 `mr-` 로). 고양이 1.2초 6×6, 강아지는
  1.05초 늦게 시작해 0.8333초 5×5 를 두 번, 공은 0.35초 뒤 0.7초 동안 포물선, 음표는 1.15초 · 1.45초,
  칩은 1.05초부터 2.2초.
- **낭독기에게도 알린다** — 칸 밖에 `<p class="visually-hidden" aria-live="polite">` 를 두고 `playing` 이
  켜질 때 사전의 `room.chip` 문장을 넣는다(꺼지면 비운다).
- **스프라이트는 미리 데워 둔다.** 스프라이트 배경은 그 요소가 처음 붙을 때(첫 누름)야 받기 시작하므로,
  그대로 두면 첫 누름에 빈 칸이 0.2초쯤 보인다. 마운트 뒤 `requestIdleCallback`(없으면
  `setTimeout(…, 1500)`)에서 `new Image().src = …` 로 두 장을 받아 둔다. CSP `img-src 'self'` 안이다.
- 움직임 줄이기 — 시안의 `@media (prefers-reduced-motion: reduce)` 줄을 그대로 옮긴다(스프라이트 대신
  강아지 춤 한 칸을 멈춰 보여 주고 칩은 그대로 뜬다).
- 렌더 루프 · `requestAnimationFrame` 은 쓰지 않는다. 움직임은 전부 CSS 가 하고 React 는 누를 때 한 번 다시
  그린다.

스프라이트 CSS 의 원리(시안 그대로) — 시트를 칸 수 배로 키우고(`background-size: 600% 600%`) 가로를
`steps(6)` 으로 0→120% 를 6번(0.2초씩), 세로를 `steps(6)` 으로 0→120% 를 1번(1.2초) 돌리면 칸이
0,1,…,35 차례로 넘어갑니다. 120% 인 이유는 `steps(n)` 이 끝값을 보여 주지 않기 때문입니다
(0,20,…,100% 가 나온다). 칸 수와 길이는 촬영 도구와 **짝**입니다(4.3절) — 한쪽만 바꾸면 춤이 중간에
끊기거나 빈 칸이 보입니다. 두 곳의 주석에 서로를 적어 둡니다.

### 3.2 `SignalPicker` — 몸짓 고르기

- `const [picked, setPicked] = useState<SignalId>('poke')`.
- 다섯 `<button type="button" aria-pressed={…}>` 를 `role="group"` + `aria-label={copy.signals.pickerLabel}`
  안에 둔다. 고른 것은 노랑 바탕(`#f4df96`), 뜻 글자는 짙게 — **인라인 스타일이 아니라** `aria-pressed="true"`
  를 선택자로 칠한다(`.mr-pick[aria-pressed="true"]`).
- 무대(벽지 + 바닥 판)에 그림 다섯 장을 **모두** 그려 두고 고른 것만 보인다(`hidden` 속성). 장마다 10KB 안팎이라
  처음부터 받아도 가볍고, 고를 때 그림이 늦게 오는 일이 없다. `loading="lazy"` 는 이 칸에서는 쓰지 않는다
  (숨긴 그림은 lazy 면 고를 때까지 안 받는다).
- 무대 아래 검은 알약에 고른 몸짓의 `motion` 문장. 낭독기에게는 그림의 `alt` 가 같은 일을 한다.
- 서버가 그린 첫 HTML 은 '콕' 이 골라진 모습. 스크립트가 없으면 고를 수 없을 뿐 칸은 멀쩡하다.

### 3.3 왜 지금 랜딩의 CSS 방식(`:checked ~`)을 버리나

`:checked ~` 는 몸짓 고르기에는 통하지만, 고양이 누르기는 "누를 때마다 처음부터 다시" 가 필요해서
라디오 두 개를 번갈아 걸고 `label` 을 겹쳐 두는 꼼수가 됩니다. 버튼이 아니라 키보드 포커스가 숨은
입력 칸에 가고, 낭독기는 라디오로 읽습니다. 두 칸이 서로 다른 방식이면 다음 사람이 헷갈리므로 둘 다
섬으로 둡니다. 비용은 React 가 이미 실려 있어 몇 KB 입니다.

---

## 4. 그림 — `landing-studio`

### 4.1 무엇을 찍나

모두 `apps/web/public/assets/miniroom/` 아래 WebP(투명 배경)입니다. 크기는 **화면에 걸리는 가장 큰 크기의
1.8~2배**로 잡았습니다(데스크톱 1440 기준으로 미니룸 한 칸의 캐릭터가 약 262px).

| 파일 | 캐릭터 · 동작 · 시각 | 크기(px) | 카메라 | 쓰는 곳 |
|---|---|---|---|---|
| `still-cat.webp` … `still-bunny.webp` (5) | 각자 `idle` 0초 | 480×480 | **방 카메라** | 미니룸(고양이 · 강아지), 캐릭터 소개 동그라미(다섯), 멤버 목록 모형(고양이 · 강아지) |
| `shelf-cat.webp` … `shelf-bunny.webp` (5) | 각자 `idle` 0초 | 480×480 | **선반 카메라**(정면에 가깝게) | 캐릭터 소개 선반 |
| `signal-poke.webp` | 강아지 `dance` (두 팔 V) | 480×480 | 방 카메라 | 몸짓 무대 |
| `signal-hop.webp` | 고양이 `hop` 가장 높이 뜬 순간 | 480×480 | 방 카메라 | 몸짓 무대, 마지막 칸 |
| `signal-wave.webp` | 판다 `wave` 팔꿈치를 꺾어 흔드는 순간 | 480×480 | 방 카메라 | 몸짓 무대 |
| `signal-heart.webp` | 오리 `shy` 두 손을 볼에 댄 순간(볼 붉힘이 보일 때) | 480×480 | 방 카메라 | 몸짓 무대, 마지막 칸 |
| `signal-sulk.webp` | 토끼 `sulk` 주저앉아 팔을 휘젓는 순간 | 480×480 | 방 카메라 | 몸짓 무대, 마지막 칸 |
| `sleep-dog.webp` | 강아지 `sleep` 반복의 한 순간(감은 눈) | 480×480 | 방 카메라 | 규칙의 뮤트 줄 |
| `profile-dog.webp` | 강아지 `wave` 눈웃음이 보이는 순간, **바닥 그림자 있음** | 240×240 | **프로필 카메라**(가까이, 몸 전체가 꽉 차게) | 왼쪽 프로필 칸(120px) |
| `sprite-cat-poke.webp` | 고양이 `poke` 를 30fps 로 36칸(t = i/30, i=0…35), 6열×6행, 왼쪽 위부터 가로로 | 칸 360×360 → 2160×2160 | 방 카메라 | 미니룸 |
| `sprite-dog-dance.webp` | 강아지 `dance` 를 30fps 로 25칸(i=0…24), 5열×5행 | 칸 360×360 → 1800×1800 | 방 카메라 | 미니룸 |

- 프로필 그림 옆의 노란 "인사 표시"(짧은 선 셋)는 그림에 굽지 않고 **마크업의 SVG** 로 얹습니다.
- 정지 그림의 그림자는 시안처럼 **CSS `filter: drop-shadow(0 8px 6px rgba(60,45,30,.22))`** 로 줍니다.
  찍을 때 바닥 그림자를 굽는 것은 프로필 하나뿐입니다(`createShadowCatcher` + `renderer.shadowMap.enabled`).
- **스프라이트 0번 칸과 정지 그림은 같은 카메라 · 같은 비율이어야 합니다.** 둘이 같은 자리(`inset: 0`)에
  겹쳐 있다가 바뀌므로, 구도가 다르면 누르는 순간 캐릭터가 튑니다. 크기(480 대 360)만 다른 것은 괜찮습니다.
- 무게 목표: 정지 그림 장당 30KB 이하, 스프라이트 장당 **250KB 이하**(시안의 것은 200KB · 139KB).
  넘으면 WebP 품질을 0.8 → 0.72 로 내리고, 그래도 넘으면 칸을 320px 로 줄인다.

### 4.2 카메라

- **방 카메라** — `pet/scene.ts` 의 `PET_CAMERA`(fov 31 · position `[0, 1.85, 7.4]` · target `[0, 1.25, 0]` ·
  yaw −0.2)를 **정사각 비율**로 씁니다. 위로 여백이 넉넉해 폴짝 · 춤이 잘리지 않습니다. 캐릭터 크기는
  `scaleMascot` 로 맞춥니다.
- **선반 카메라** — 방 카메라에서 yaw 만 0 에 가깝게(정면).
- **프로필 카메라** — 방 카메라보다 가까이, 몸 전체가 정사각을 채우게.

세 카메라의 정확한 값은 **구현하면서 판단**합니다. 기준은 시안 그림과 나란히 놓았을 때 캐릭터의 자리 ·
크기 · 각도가 같아 보이는 것입니다. 정한 값은 `studio.ts` 맨 위 상수로 두고 왜 그 값인지 한 줄씩 적습니다.

### 4.3 동작을 멈춰 세우는 법

- 쉬는 자세(바인드 포즈)로 그리면 표정 부품이 얼굴에 드러납니다(DEVELOPMENT.md "표정 부품은 뼈로 꺼내고
  숨긴다"). **반드시 동작 클립을 틀고 그 시각으로 감은 뒤** 그립니다 — `const action = mixer.clipAction(clip);
  action.play(); mixer.setTime(t)`.
- 정지 그림의 시각(`hop` 의 가장 높은 순간 등)은 **구현하면서 판단**합니다. 처음에는 클립 길이의 비율로 잡아
  보고(`dance` 0.25, `hop` 0.35, `wave` 0.5, `shy` 0.5, `sulk` 0.6, `sleep` 0, `wave`(프로필) 0.5), 찍은 그림을
  열어 보며 고칩니다. 정한 시각은 상수로 남깁니다.
- **스프라이트 칸 수는 클립 길이에서 나온다** — `frames = Math.round(clip.duration * 30)`. 이것이 36(poke) ·
  25(dance)가 아니면 **찍지 않고 오류로 멈춥니다.** CSS 의 `steps(6)` · `steps(5)` 와 시간이 이 숫자에 묶여
  있어서, glb 를 고쳐 동작 길이가 바뀌면 CSS 도 함께 고쳐야 하기 때문입니다. 오류 문장에 "miniroom.css 의
  스프라이트 시간도 함께 고친다" 를 적습니다.
- 칸 모으기는 촬영 화면 안에서 합니다 — WebGL 캔버스에 한 칸 그리고 2D 캔버스(2160×2160)의 제자리에
  `drawImage`, 다 모으면 `toDataURL('image/webp', q)`. 썸네일처럼 "WebP 가 아니면 오류" 검사를 둡니다.
- 자원 해제 — 썸네일 화면처럼 캐릭터마다 `mixer.stopAllAction()` · `uncacheRoot` · `disposeMascot`, 끝에
  `renderer.dispose()` · `forceContextLoss()`.

### 4.4 결과와 테스트

- `make-landing-images.js` 는 `make-thumbnails.js` 를 그대로 본뜹니다(숨긴 창, `data-ready` 기다리기, 오류
  전달, data URL → 파일). 결과를 `apps/web/public/assets/miniroom/<이름>.webp` 에 쓰고, 쓴 크기를 찍습니다.
- `landing-studio/sources.json` — `{ "glb": { "<동물>": "<sha256>" }, "sprites": { "cat-poke": { "clip": "poke", "frames": 36 }, "dog-dance": { "clip": "dance", "frames": 25 } } }`.
  **`public/` 에 두지 않습니다** — 거기 두면 웹에 그대로 공개됩니다.
- `test/landing-images.test.ts` — 위 표의 파일이 모두 있고 WebP 인지, `sources.json` 의 sha256 이 지금 glb 와
  같은지("어긋나면 npm run landing-images"). `thumbnails.test.ts` 와 같은 모양입니다.

---

## 5. 글꼴

- 파일: `apps/web/lib/fonts/galmuri11-bold.woff2` — 받는 곳은 `https://unpkg.com/galmuri@2.40.3/dist/Galmuri11-Bold.woff2`,
  **166,632 바이트, sha256 `8643094f395aa2dbad6bc4385cc043314801eaec2e759d549435ec8ac4f2d078`**(시안 캔버스가 쓰던 파일과 같다).
  받은 뒤 sha256 을 확인하고 넣습니다.
- 라이선스: 같은 패키지의 `ofl.md` 를 `apps/web/lib/fonts/LICENSE-Galmuri.md` 로 함께 넣습니다(SIL OFL 1.1).
- `lib/fonts.ts` 와 **다른 모듈**에 둡니다 — `lib/pixel-font.ts`:

```ts
export const pixelFont = localFont({
  src: './fonts/galmuri11-bold.woff2',
  weight: '700',
  display: 'swap',
  preload: true,
  variable: '--font-pixel',
  fallback: ['Apple SD Gothic Neo', 'Malgun Gothic', 'sans-serif'],
})
```

  `Landing.tsx` 만 이것을 import 하고 맨 바깥 요소에 `pixelFont.variable` 을 붙입니다. 그래야 미리 받기
  링크가 랜딩에만 붙고 받기 페이지는 이 글꼴을 받지 않습니다. 본문까지 칠하므로 `preload: true` 입니다
  (학교안심은 제목만이라 `false` 였다).
- 굵기는 700 한 벌. 시안이 모든 글자를 700 으로 칠합니다. 크기는 시안대로 12 · 24 · 36 · 48px —
  **도트 글꼴이라 이 배수에서 또렷합니다.** 반응형에서도 이 네 값 밖으로 늘리거나 줄이지 않습니다
  (`clamp()` 로 유동 크기를 주면 도트가 뭉갭니다). 좁은 화면에서는 48 → 36 처럼 단계로 내립니다.
- CSP 의 `font-src 'self'` 는 그대로 필요합니다.

---

## 6. 스타일 — `miniroom.css`

### 6.1 인라인 스타일은 하나도 남기지 않는다

**CSP 가 `style-src 'self'` 라서 `style="…"` 속성은 브라우저가 오류 없이 무시합니다.** React 의 `style` prop 도
서버가 그린 HTML 에 `style` 속성으로 나가므로 같습니다. 시안의 인라인 스타일은 전부 클래스로 옮기고,
`Landing.tsx` · `MiniRoomDemo.tsx` · `SignalPicker.tsx` 에 `style=` 을 쓰지 않습니다. 캐릭터마다 · 몸짓마다
다른 값(탭 색 등)은 `data-*` 속성 선택자나 수식어 클래스로 칠합니다. 이것을 `check-site.js` 가 봅니다(10.2절).

### 6.2 토큰

`miniroom.css` 맨 위 `.mr`(랜딩 맨 바깥 요소) 에 둡니다. `:root` 에 두지 않는 이유는 받기 페이지와 이름이
겹치지 않게 하려는 것입니다(어차피 한 페이지에 둘이 함께 실리지 않지만, 나중에 받기 페이지를 새로 만들 때
이 토큰을 옮겨 쓰기 쉽다).

| 토큰 | 값 | 쓰는 곳 |
|---|---|---|
| `--sky` | `#d6ecf8` | 페이지 바탕(흰 점 `radial-gradient(circle, #fff 1.6px, transparent 1.9px)` 22px) |
| `--frame` · `--frame-line` | `#a8d6ef` · `#6aa6cc` | 미니룸 틀, 바깥 외곽선 |
| `--card` · `--card-line` | `#fff` · `#d3e4ef` | 카드 |
| `--card-soft` | `#f2f8fc` | 받기 상자 · 말풍선 · FAQ 질문 줄 |
| `--rule` | `#a9c6d8` | 점선 |
| `--ink` · `--ink-soft` | `#343849` · `#5b6479` | 글자 |
| `--brick` · `--brick-deep` | `#a5532f` · `#7d3d22` | 강조 글자 · 링크 |
| `--peach` · `--peach-deep` | `#f3a77c` · `#d98558` | 단추 · 단추 아래 두께 |
| `--yellow` · `--green` · `--pink` · `--blue` | `#f4df96` · `#b3d5a5` · `#eeb0c3` · `#9fcdea` | 탭 · 번호 동그라미 · 고른 몸짓 |
| `--wall-pink` · `--wall-pink-dot` | `#fbe6ec` · `#f4cdda` | 내 화면 벽 · 몸짓 무대 |
| `--wall-green` · `--wall-green-line` | `#e4f1d9` · `#cfe4bd` | 친구 화면 벽 · 선반 · 마지막 칸 |
| `--floor-wood` · `--floor-tile` | `#ddb184` · `#f2e2bd` | 바닥 판 |
| `--drop` | `drop-shadow(0 8px 6px rgba(60,45,30,.22))` | 캐릭터 그림자 |

`color-scheme: light` 를 `.mr` 에 겁니다. 다크 모드 줄은 두지 않습니다.

로고 — `PeekMark` 는 `var(--ink)` · `var(--accent-text)` 로 칠합니다. `.mr-logo svg { --ink: #000; --accent-text: #000; }`
로 덮어 시안처럼 검정 한 색으로 씁니다.

### 6.3 레이아웃과 너비

시안은 1440px 고정 그림입니다. 실제 페이지는 유동이어야 합니다.

- 바깥 폭: `max-width: 1312px`(시안 1440 − 좌 40 − 우 88), 가운데 정렬, 양옆 여백은 데스크톱에서
  `40px` / `88px`(오른쪽은 세로 탭 자리), 그 아래에서는 `16px`.
- **데스크톱(1081px 이상)** — 틀 안이 `grid-template-columns: 340px minmax(0, 1fr)`, 탭은 틀 오른쪽 밖에
  세로(`position: absolute; right: -48px; writing-mode: vertical-rl`).
- **태블릿(1080px 이하)** — 틀 안이 한 줄. 탭이 틀 맨 위에 가로 스크롤(`overflow-x: auto`, 스크롤바 숨김),
  왼쪽 칸이 그 아래, 카드들이 이어진다. 몸짓 칸 · 규칙 줄 · 설치 두 단 · 시작하기 세 칸이 한 줄로 쌓인다
  (태블릿 시안 그대로). 선반은 다섯 칸 그대로.
- **모바일(600px 이하)** — 틀 안쪽 여백 12px, 카드 안쪽 여백 18px 16px, 머리줄이 줄바꿈(`flex-wrap`),
  선반은 가로 스크롤, 미니룸 아래 말풍선이 틀 밖으로 밀리지 않게 시안의 `margin-bottom: 44px` 를 따른다.
  큰 제목 48 → 36, 마지막 칸 36 → 24 (5절의 단계).
- 세 경계값은 **구현하면서 판단**해도 됩니다. 기준은 태블릿 시안(820)과 모바일 시안(390)이 그 폭에서 그대로
  나오는 것입니다.

### 6.4 캐릭터를 세우는 자리

지금 관례("맨 베이지 바탕 위에 세우지 않는다")를 새 바탕에 맞게 바꿉니다. **흰 고양이는 흰 카드(`#fff`) 위에
맨몸으로 두지 않습니다.** 시안도 그렇게 되어 있습니다 — 고양이는 늘 벽지(분홍 · 초록) 판 위에 서고, 흰 카드
위에 맨몸으로 서는 것은 갈색 강아지(프로필 · 뮤트 줄)뿐입니다. 만들고 나서 흰 고양이의 가장 밝은 면과
`--wall-pink` · `--wall-green` 의 ΔE2000 을 재어 `miniroom.css` 머리 주석에 적습니다(지금 관례의 13~17 과 견줄
수 있게).

---

## 7. 사전(`lib/copy.ts`) 모양

`Copy` 타입에서 **옛 랜딩만 쓰던 열쇠를 지우고 새 랜딩 열쇠로 바꿉니다.** 받기 페이지 · 구조화 데이터 ·
메타데이터가 쓰는 열쇠(`locale` · `other` · `download` · `install` · `faq` · `footer` · `downloadStrings` ·
`visits` · `app` · `meta` · `skipToContent`)는 모양을 유지합니다.

```ts
nav: {
  tabsLabel: string            // 탭 묶음의 이름 (낭독기용) — '미니홈피 메뉴'
  room: string; signals: string; friends: string; start: string
  download: string             // 머리줄 단추 · 탭 · 마지막 칸 단추가 함께 쓰는 '다운로드'
}
profile: { alt: string }       // 프로필 그림 설명
hero: {
  lead: string                 // 작은 줄 '데스크탑 PC에서,'
  emphasis: string             // 큰 줄 앞 강조 낱말 '몸짓'
  tail: string                 // 큰 줄 나머지 '으로 대화해요!'
  sub: string                  // '서로의 화면에서 캐릭터를 눌러보세요.'
  points: string[]             // 점 목록 네 줄
  freeNote: string             // '100% 무료! 지금 바로 사용해보세요 :)'
  download: string             // '다운로드 받기' — DownloadButtons 가 바꿔 단다
  warns: string; warnsLink: string
}
room: {
  heading: string              // '내 화면 · 친구 화면'
  howTo: string                // '어떻게 시작해요?'
  mine: string; friend: string // 두 칸 이름표 '내 화면' · '친구 화면'
  hint: string                 // '동물 캐릭터를 눌러 보세요!'
  pokeLabel: string            // 고양이 단추의 aria-label
  chip: string                 // '방금 내가 콕!' — 칩과 낭독기 알림
  lineupLabel: string          // '캐릭터 소개'
}
quiet: { heading: string; stickers: string[]; bodyStrong: string; body: string }
signals: { heading: string; sub: string; pickerLabel: string; items: { id; name; meaning; motion; alt }[] }
friends: { heading: string; sub: string; items: { id; name; trait }[] }
start: {
  heading: string
  steps: { title: string; body: string }[]
  codeSample: string; codeNote: string
  roster: { label: string; room: string; count: string; me: string; friend: string }  // 멤버 목록 모형
}
rules: {
  heading: string                                   // '이 방의 규칙'
  members: { big: string; unit: string; body: string }
  rooms: { big: string; unit: string; body: string }
  mute: { title: string; body: string }
  float: { title: string; body: string }
}
install: { label; heading: ReactNode; sub; macos; windows }   // heading 은 줄바꿈이 있어 ReactNode
faq: { label; heading; items }
final: { heading: ReactNode; note: ReactNode }      // 단추 글자는 nav.download 가 아니라 hero.download('다운로드 받기')
```

`demo` · `room.members/rooms/sleep/clear`(옛 네 칸) · `start` 의 옛 모양 · `hero.howTo/note/tail(ReactNode)` 는 지웁니다.
`copy.ts` 의 주석 중 "히어로 오른쪽의 데모 영상" · "받기 버튼 바로 아래 한 줄 … 혼자서는 시작되지 않는다" 같은
옛 설명도 함께 지웁니다(기획서가 그 줄을 두지 않기로 했다).

### 7.1 한국어 문구 — 시안에서 바꾸는 곳

시안 문장을 그대로 옮기되 기획서 결정에 따라 아래만 다릅니다.

| 자리 | 시안 | 실제 |
|---|---|---|
| 점 목록 넷째 줄 | 조용히 하고 싶을 땐, 뮤트(음소거) 가능 | 조용히 하고 싶을 땐, **뮤트(재우기)** 가능 |
| 미니룸 칸 제목 | 내 PC · 친구 PC | **내 화면 · 친구 화면** |
| 두 칸 이름표 | 내 방 · 친구 방 | **내 화면 · 친구 화면** |
| 시작하기 제목 | 가입 X, 초대는 프라이빗 코드로 간편하게 | 가입 X, 초대는 **초대코드**로 간편하게 |
| 시작하기 둘째 칸 | 방을 만들고 프라이빗 코드 공유 / 방에 있는 프라이빗 코드를… | 방을 만들고 **초대코드** 공유 / 방에 있는 **초대코드**를… |
| 규칙 5명 | 한 방에 5명의 멤버까지 만들 수 있어요. | 한 방에 5명의 멤버까지 **함께할 수 있어요.** |
| 규칙 뮤트 제목 | 조용히 하고 싶으면 뮤트 | 조용히 하고 싶으면 **뮤트(재우기)** |
| 규칙 숨기기 | '캐릭터 숨기기' | 앱 사전의 실제 문구 **'이 캐릭터 숨기기'** |
| FAQ 멤버 초대 답 | (다른 질문의 답) | 초대하는 방법: "방을 만들면 8자리 초대코드가 나와요. 그 코드를 멤버에게 보내면, 멤버는 앱을 받아 켠 뒤 코드만 넣으면 같은 방에 들어와요. 코드는 24시간 동안 쓸 수 있어요." |
| FAQ 혼자 | (콕 찌를 상대 문장 빠짐) | 끝에 **"콕 찌를 상대가 아직 없을 뿐이에요."** 를 남긴다(지금 사전 문장 그대로) |
| 마지막 칸 설명 | 일본어, 중국어 | 시안 그대로(**한국어, English, 일본어, 중국어**) |

FAQ `id` — 질문이 바뀐 "멤버 초대" 는 `faq-invite` 로 바꾸고 나머지(`faq-what` · `faq-free` · `faq-alone` ·
`faq-work` · `faq-first-open`)는 그대로 둡니다. 구조화 데이터의 `@id` 가 이것을 씁니다.

### 7.2 영어 문구 — 새로 쓴다

시안이 한국어뿐이라 영어는 **구현하면서 새로 씁니다.** 따를 것:

- 방은 `team`, 사람은 `teammate`(기획서 "부르는 말은 언어마다 다르다"). 초대코드는 앱과 같은 **invite code**.
- 뮤트는 **"mute (“Let it sleep” in the app)"** 처럼 앱 영어판 버튼 이름(`app.sleep` = "Let it sleep")을 괄호로.
  "silence" · "sound" 처럼 소리를 떠올리는 말은 쓰지 않는다.
- 두 칸은 **"Your screen" · "Friend's screen"**. "room" 은 쓰지 않는다.
- **해 보라고 부르는 톤.** 첫 줄 아래 한 줄은 지금 영어 사전의 그 문장("Tap the characters on each other's screens." 류)을 잇는다.
  가치를 설명하는 점잖은 문장은 피한다.
- Linux 는 앞세우지 않는다.
- 설치 단계 · FAQ 는 지금 영어 사전 문장을 시안의 새 구성에 맞게 고쳐 쓴다(구조화 데이터와 같은 원본).

---

## 8. 방문자 카운터 달기

- 랜딩 머리줄: `<VisitCounter strings={copy.visits} />`. 모양은 `miniroom.css` 에 `.visit-counter`(12px,
  `--ink-soft`, `white-space: nowrap`) · `.visit-counter b`(`--brick`) · `.visit-sep`(앞뒤 한 칸) ·
  `.visually-hidden`(표준 한 줄 숨김).
- 받기 페이지: `DownloadPage.tsx` 의 `Chrome` 안에 `<VisitCounter />`. 아무것도 그리지 않으므로 `classic.css`
  에 손댈 것이 없다.
- 숫자가 오기 전 · 못 오면 칸이 없다. 머리줄은 로고 · 카운터 · (오른쪽으로 민) 언어 · 단추 순이라
  카운터가 나중에 나타나도 오른쪽 묶음은 움직이지 않는다.

서버 쪽(`landing_visit()` · `/api/visits/`)은 이미 있으므로 고치지 않습니다. **사람이 할 일**: Supabase 콘솔에서
`supabase/schema.sql` 실행(개발 프로젝트 먼저, 확인 뒤 운영 — DEVELOPMENT.md 의 순서). 스키마를 다시 돌린 뒤
함께 챙길 것은 CLAUDE.md 에 있습니다. Vercel 웹 프로젝트에 `SUPABASE_URL` · `SUPABASE_ANON_KEY`.

---

## 9. 받기 페이지를 지키는 법 (요약)

1. 레이아웃에서 스타일시트 import 를 빼고, 받기 페이지 두 장이 `classic.css` + `pretendard.css` 를 직접 읽는다.
2. `classic.css` 는 지금 `globals.css` 에서 랜딩 전용 절만 뺀 것이다.
3. 받기 페이지가 쓰는 컴포넌트(`SiteHeader` · `SiteFooter` · `PeekMark` · `DownloadPage`)는 모양을 바꾸지 않는다.
   `SiteHeader` 에서는 랜딩 전용 분기만 지운다 — 받기 페이지는 그 분기를 탄 적이 없으므로 결과 HTML 이 같다.
4. 확인: 바꾸기 전과 뒤의 `/download/` · `/en/download/` 를 같은 폭(1440 · 820 · 390)으로 찍어 견준다(13절).

---

## 10. 보안 정책 · 점검 · 받기 단추

### 10.1 `middleware.ts`

- **`media-src 'self'` 를 지운다.** 영상이 없어졌고 받기 페이지도 미디어를 쓰지 않는다. 열어 둘 이유가 없는
  곳은 열지 않는다.
- `font-src` 줄의 주석 "제목 글꼴(Jua)" 을 "새 랜딩은 Galmuri11(`lib/pixel-font.ts`), 받기 페이지는 학교안심 ·
  Pretendard" 로 고친다.
- `style-src 'self'` 의 주석 "랜딩은 인라인 스타일을 하나도 쓰지 않는다" 는 그대로 참이어야 한다.

### 10.2 `scripts/check-site.js`

| 바꿀 것 | 어떻게 |
|---|---|
| 6. JS 예산 머리 주석 | "랜딩 본문에 `'use client'` 를 하나 들이면" → "손에 반응하는 두 칸만 섬으로 두었다(`MiniRoomDemo` · `SignalPicker`). 섬을 늘리면 이 숫자가 뛴다". 한도 190 은 그대로 |
| 1. 참조 파일 | 머리 주석의 "지금 랜딩에는 그런 그림이 없지만" → 스프라이트 시트 두 장이 CSS 배경으로 걸린다. 검사 자체는 그대로 값을 한다 |
| **새 검사 11 — 인라인 스타일이 없는가** | 네 페이지 HTML 에 `\sstyle="` 가 있으면 실패. "CSP 가 `style-src 'self'` 라 브라우저가 이 속성을 조용히 버린다 — 시안의 인라인 스타일을 옮기다 남긴 것" 을 메시지에 |
| **새 검사 12 — 글꼴이 섞이지 않았는가** | `/` · `/en/` HTML 에 `galmuri` 미리 받기(`<link rel="preload" … as="font"`)가 있고, `/download/` · `/en/download/` 에는 없는지. 받기 페이지가 새 랜딩 글꼴을 받으면 163KB 를 헛받는다 |
| 마지막 줄 문장 | 새 검사 둘을 목록에 더한다 |

### 10.3 `DownloadButtons`

새 히어로 단추는 동그라미 재생 아이콘 + 글자 두 칸이라 `hero.textContent = …` 가 아이콘까지 지웁니다.

```ts
const label = hero.querySelector<HTMLElement>('[data-hero-download-label]') ?? hero
label.textContent = …
```

두 자리(폰의 "내 컴퓨터로 보내기", 복사 뒤 "복사됨", 데스크톱의 "{target}용 받기") 모두 `label` 을 바꿉니다.
`href` 는 그대로 `hero` 에 겁니다. 마크업 쪽은 `<a … data-hero-download><span …>아이콘</span><span data-hero-download-label>다운로드 받기</span></a>`.

---

## 11. 지우는 것 · 남기는 것

| 파일 | 어떻게 | 왜 |
|---|---|---|
| `public/assets/demo-{ko,en}.{webm,mp4}` · `demo-{ko,en}-poster.webp` · `demo-{ko,en}-still.webp` | 지운다 | 영상 데모가 없어졌다 |
| `public/assets/signal-*.webp` (옛 것 5) | 지운다 | 새 그림은 `miniroom/` 아래 |
| `public/assets/friend-{dog,panda,duck,bunny}.webp` | 지운다 | |
| `public/assets/friend-cat.webp` · `characters.webp` · `team-window.webp` · `team-window-en.webp` | **남긴다** | README 가 운영 주소로 앞의 셋을 그림으로 건다. `jsonld.ts` 의 `screenshot` 이 `team-window` · `characters` 를 가리킨다. `team-window-en.webp` 는 쓰는 곳을 grep 해 보고 없으면 지운다 |
| `og.png` · 아이콘 | 남긴다 | 범위 밖 |
| `app/pretendard.css` · `public/fonts/pretendard/` · `lib/fonts.ts` · 학교안심 글꼴 | 남긴다 | 받기 페이지가 쓴다 |
| `apps/desktop/src/renderer/demo-video/` · `scripts/make-demo-video.js` · `pet/critter.ts` · `pet/animations.ts` 와 그 테스트 | **이번에는 남긴다** | 이제 랜딩에 쓰이지 않는다. 걷어 내는 일은 BACKLOG 로. DEVELOPMENT.md 에 "랜딩에 쓰이지 않는다" 만 적는다 |

---

## 12. 문서

### 12.1 DEVELOPMENT.md (이 저장소, developer 가 구현과 함께)

- "구조" 의 `apps/web` 트리 — `components/` 설명을 "랜딩 한 벌(`Landing.tsx`) + 섬 둘 + 받기 페이지 몫", `app/` 에
  `miniroom.css`(랜딩) · `classic.css`(받기 페이지의 옛 모습) 를 적는다.
- `apps/desktop` 트리에 `landing-studio/` 한 줄(배포본에는 안 들어간다), `demo-video/` 설명을 "예전 캐릭터. 이제 랜딩에
  쓰이지 않는다" 로.
- "랜딩페이지 그림은 아직 예전 캐릭터 코드로 뜬 것입니다" 문단을 "랜딩 그림은 `npm run landing-images` 가 glb 로 찍는다
  (`apps/web/public/assets/miniroom/`). glb 를 고치면 썸네일과 함께 다시 찍는다" 로 바꾼다.
- "glb 를 바꾸는 법" 의 마지막 문장에 `npm run landing-images` 를 더한다.
- "예전 캐릭터 코드는 데모 영상 도구만 씁니다" 절 — 데모 영상이 랜딩에서 빠졌다는 것을 적는다.
- "자주 쓰는 명령" 에 `npm run landing-images` 한 줄.
- "배포하기 → 랜딩페이지" 의 "마크업은 `components/Landing.tsx` 한 벌" 문단에 섬 둘과 방문자 카운터를 더한다.
- "기능별 설계 문서" 표의 이 문서 상태를 "구현 완료 (리뷰 대기)" 로.
- **"시작하기 → 2. 실행" 의 초대코드 글자 수 문장은 건드리지 않는다.** 다른 브랜치에서 따로 고쳤으므로, 여기서
  손대면 머지할 때 부딪힌다.

### 12.2 CLAUDE.md (이 저장소에 없는 작업 문서 — 따로 고친다)

이 파일은 이 저장소에 들어 있지 않으므로(DEVELOPMENT.md "기능별 설계 문서" 아래 안내) **이 브랜치의 커밋에
섞지 않습니다.** 고칠 곳은 "랜딩페이지(apps/web) 관례" 절이고,
내용은 이렇습니다.

| 지금 문단 | 바꾼 뒤 |
|---|---|
| 랜딩 본문에 `'use client'` 를 들이지 마세요 … 190KB | `Landing.tsx` 는 서버 컴포넌트로 둔다. **손에 반응하는 칸만 작은 섬**(`MiniRoomDemo` · `SignalPicker` · `VisitCounter` · `DownloadButtons`). 섬을 더하기 전에 CSS 로 되는지 본다. 190KB 한도 그대로 |
| 손에 반응하는 것은 CSS 로 (`:checked ~`, 입력 칸이 앞선 형제) | **지운다**(그 구조가 없어졌다). 대신 "움직임은 CSS 키프레임이 하고 React 는 누를 때 한 번 다시 그린다. 스프라이트 칸 수 · 시간은 촬영 도구와 짝" |
| 히어로 데모는 영상입니다 (단색 바탕 · Dock 아이콘 · `<video>` HTML · `media-src` · 정지 그림) | **"맨 위 장면은 손님이 직접 누르는 미니룸이다"** 로 바꾸고 영상 이야기는 지운다. `npm run landing-images` · 스프라이트 0번 칸과 정지 그림의 구도가 같아야 한다는 것 · glb 를 고치면 다시 찍는다는 것 |
| 캐릭터를 맨 베이지 바탕 위에 세우지 마세요 (ΔE 1.6) | **흰 고양이를 흰 카드 위에 맨몸으로 두지 않는다** — 벽지 판 위에. 잰 ΔE 를 적는다 |
| 제목 학교안심 · 본문 Pretendard, 본문에 제목 글꼴 금지 | **새 랜딩은 Galmuri11 Bold 한 벌이 전부를 칠한다**(163KB, 12 · 24 · 36 · 48px 단계만 — 도트 글꼴). 학교안심 · Pretendard 는 받기 페이지(옛 모습)만 쓴다. `font-src 'self'` |
| 그림은 WebP, 두 배 · 예전 코드 캐릭터로 뜬 그림 · 3D 로 그리는 길은 미정 | 그림은 WebP 이고 `npm run landing-images` 가 glb 로 찍는다(`public/assets/miniroom/`). README 가 거는 옛 그림 셋은 README 를 고칠 때까지 남긴다 |
| (새로) | **시안의 인라인 `style` 은 전부 클래스로 옮긴다.** `style-src 'self'` 라 React `style` prop 도 조용히 버려진다. `check-site.js` 가 본다 |
| (새로) | **새 랜딩과 받기 페이지는 스타일시트가 다르다**(`miniroom.css` / `classic.css`). 레이아웃이 아니라 페이지가 import 한다. 받기 페이지를 새로 만들면 `classic.css` 를 통째로 지운다 |
| (새로) | 새 랜딩은 밝은 모드 한 벌 |
| 랜딩은 Supabase 를 쓰지 않는다 (지금 CLAUDE.md 본문에는 이 문장이 없고 PRODUCT.md 가 그렇게 부른다) | 방문자 카운터가 우리 서버 라우트를 거쳐 Supabase 를 쓴다. 브라우저 · CSP · HTML 에는 Supabase 가 없다 |

"나라말은 `copy.ko.tsx` · `copy.en.tsx` 에만" · "구조화 데이터는 만들어 낸다" · "주소는 `site.ts` 한 곳" ·
"정적 export 를 쓰지 않는다" 와 그 아래 CSP 이야기는 그대로입니다.

---

## 13. 확인

1. `npm ci` (dependabot 커밋을 지나왔으면) → `npm run landing-images` → 찍힌 그림을 하나씩 열어 시안 그림과 견준다.
2. `npm test` · `npm run typecheck` · `npm run lint` · `npm run build` · `npm run check:site` — 다섯이 통과.
   `check:site` 출력에서 JS 예산 숫자를 PR 본문에 적는다(지금 170KB 안팎).
3. `npm run site` 로 띄워 `/` · `/en/` 을 **1440 · 820 · 390** 폭에서 찍어 세 시안과 견준다. 이 저장소에는 브라우저
   자동화 의존성이 없으므로, 찍는 길은 **구현하면서 판단**한다 — 앱 쪽 Electron 을 숨긴 창으로 띄워
   `webContents.capturePage()` 로 찍는 스크립트를 임시로 돌리는 것이 새 의존성 없이 되는 길이다(커밋하지 않는다).
4. 고양이를 눌러 1.2초 콕 → 1.05초부터 강아지 춤 두 번 → 3.4초 뒤 말풍선이 돌아오는지. 연달아 눌러 처음부터
   다시 도는지. 키보드(Tab → Enter/Space)로도 되는지. 움직임 줄이기 설정에서 멈춘 모습이 나오는지.
5. 몸짓 다섯을 눌러 그림과 알약 문장이 바뀌는지, `aria-pressed` 가 따라가는지.
6. 받기 페이지 두 장을 바꾸기 전 커밋(`be44173`)과 같은 폭에서 찍어 **같은지** 견준다.
7. 개발 서버의 콘솔에 CSP 위반(특히 `style-src`)이 없는지.
8. 숫자는 Supabase 값 없이 띄우면 칸이 없어야 하고(503), 값을 넣고 띄우면 TODAY · TOTAL 이 뜬다(개발 프로젝트로).

---

## 구현하면서 판단할 것

- 세 카메라의 정확한 값과 정지 그림의 시각 (4.2 · 4.3) — 시안 그림과 견주어 정하고 상수로 남긴다.
- 반응형 경계값 (6.3) — 태블릿 · 모바일 시안이 그 폭에서 그대로 나오게.
- 영어 문장 (7.2) — 규칙을 따라 새로 쓴다.
- 눈 확인 캡처를 어떻게 찍을지 (13-3).
- WebP 품질과 스프라이트 칸 크기 (4.1 의 무게 목표 안에서).
