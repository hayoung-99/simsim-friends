import type { Copy, Step } from '../lib/copy'
import { pixelFont } from '../lib/pixel-font'
import { BRAND, DOWNLOAD_PATHS, REPO_URL, RELEASES_LATEST, RELEASES_PAGE } from '../lib/site'
import { DownloadButtons } from './DownloadButtons'
import { Lines } from './Lines'
import { MiniRoomDemo } from './MiniRoomDemo'
import { PeekMark } from './PeekMark'
import { SignalPicker } from './SignalPicker'
import { VisitCounter } from './VisitCounter'

/**
 * 랜딩 한 장 — 미니룸 (2026-12). 마크업은 여기 한 벌뿐이고 나라말은 `copy` 로 들어온다.
 *
 * **여기는 서버 컴포넌트다.** 손에 반응하는 칸만 작은 클라이언트 섬으로 둔다 — 고양이 누르기
 * (`MiniRoomDemo`), 몸짓 고르기(`SignalPicker`), 방문자 카운터(`VisitCounter`), 받기 단추
 * (`DownloadButtons`). 섬을 더하기 전에 CSS 로 되는지 먼저 보고, 늘리면 `check-site.js` 의 자바스크립트
 * 예산(190KB)이 뛰는 것으로 알게 된다. 움직임은 CSS 키프레임이 하고 React 는 누를 때 한 번 다시 그릴 뿐이다.
 *
 * 스타일은 `app/miniroom.css`(페이지가 import 한다). **인라인 `style` 을 쓰지 않는다** — CSP 가
 * `style-src 'self'` 라 브라우저가 조용히 버린다.
 */

/** 조각을 마크업으로. 맨 문장이 필요한 곳(구조화 데이터)은 `stepText` 가 맡는다. */
function renderStep(step: Step) {
  return step.map((part, index) =>
    typeof part === 'string' ? part : <strong key={index}>{part.strong}</strong>,
  )
}

/** 동그라미 안에 얼굴이 보이게 자른 캐릭터 그림. 흰 고양이는 늘 초록 벽지 위에 선다(`miniroom.css` 머리 주석) */
function Dot({ id }: { id: string }) {
  return (
    <span className="mr-avatar-dot">
      <img src={`/assets/miniroom/still-${id}.webp`} alt="" width={480} height={480} loading="lazy" decoding="async" />
    </span>
  )
}

/** 노란 인사 표시. 그림에 굽지 않고 마크업으로 얹는다(`profile-dog.webp` 는 강아지만 있다) */
function Hello() {
  return (
    <svg className="mr-hello" viewBox="0 0 480 480" aria-hidden="true" focusable="false">
      <g fill="none" stroke="#f4d44e" strokeWidth="12" strokeLinecap="round">
        <path d="M24 56 L96 84" />
        <path d="M30 112 L96 112" />
        <path d="M30 168 L96 148" />
      </g>
    </svg>
  )
}

const TAB_KEYS = ['room', 'signals', 'friends', 'start', 'download'] as const

export function Landing({ copy }: { copy: Copy }) {
  const home = copy.locale === 'en' ? '/en/' : '/'
  const downloadHref = copy.locale === 'en' ? DOWNLOAD_PATHS.en : DOWNLOAD_PATHS.ko
  const [firstStep, codeStep, lastStep] = copy.start.steps

  return (
    <div className={`mr ${pixelFont.variable}`} id="top">
      <a className="skip" href="#main">
        {copy.skipToContent}
      </a>

      <div className="mr-page">
        <header className="mr-header">
          <a className="mr-logo" href={home}>
            <PeekMark />
            <span>{BRAND}</span>
          </a>
          <VisitCounter strings={copy.visits} />
          <nav className="mr-header-nav">
            <a className="mr-lang" href={copy.other.href} hrefLang={copy.other.lang} lang={copy.other.lang}>
              {copy.other.short}
            </a>
            {/* 머리줄의 "다운로드" 는 받기 페이지로 간다. 탭의 "다운로드" 는 이 페이지의 `#download` 칸이다 */}
            <a className="mr-btn" href={downloadHref}>
              {copy.nav.download}
            </a>
          </nav>
        </header>

        <main id="main">
          <div className="mr-frame">
            {/* 탭은 한 벌이다. 태블릿 · 모바일은 틀 맨 위에 가로로, 데스크톱은 틀 오른쪽 밖에 세로로 선다 */}
            <nav className="mr-tabs" aria-label={copy.nav.tabsLabel}>
              {TAB_KEYS.map((key) => (
                <a key={key} className="mr-tab" data-tab={key} href={`#${key}`}>
                  {copy.nav[key]}
                </a>
              ))}
            </nav>

            {/* ── 프로필 칸 ── */}
            <section className="mr-card mr-profile" aria-labelledby="hero-heading">
              <div className="mr-avatar">
                <img src="/assets/miniroom/profile-dog.webp" alt={copy.profile.alt} width={240} height={240} />
                <Hello />
              </div>
              <h1 className="mr-h1" id="hero-heading">
                <span className="mr-h1-lead">{copy.hero.lead}</span>
                <span className="mr-h1-big">
                  <em>{copy.hero.emphasis}</em>
                  <span>{copy.hero.tail}</span>
                </span>
              </h1>
              <p className="mr-lead">{copy.hero.sub}</p>
              <ul className="mr-points">
                {copy.hero.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
              <div className="mr-getbox">
                <p className="mr-free">{copy.hero.freeNote}</p>
                <a className="mr-btn mr-btn-big" href={RELEASES_LATEST} data-hero-download>
                  <span className="mr-play" aria-hidden="true">
                    <svg viewBox="0 0 16 16" focusable="false">
                      <path d="M5 3.2v9.6L12.6 8z" fill="currentColor" />
                    </svg>
                  </span>
                  <span data-hero-download-label>{copy.hero.download}</span>
                </a>
                {/*
                  받기 단추 **바로 아래**다. 경고 이야기가 한참 아래에만 있으면, 누르는 순간 페이지를
                  떠나는 사람에게는 없는 것과 같다.
                */}
                <p className="mr-warn">
                  {copy.hero.warns} <a href="#install">{copy.hero.warnsLink}</a>
                </p>
              </div>
            </section>

            <div className="mr-column">
              {/* ── 미니룸 ── */}
              <section className="mr-card" id="room" aria-labelledby="room-heading">
                <div className="mr-card-head">
                  <h2 id="room-heading">{copy.room.heading}</h2>
                  <a href="#start">{copy.room.howTo}</a>
                </div>
                <MiniRoomDemo strings={copy.room} />
                <div className="mr-lineup">
                  <p>{copy.room.lineupLabel}</p>
                  <ul>
                    {copy.friends.items.map((friend) => (
                      <li key={friend.id}>
                        <Dot id={friend.id} />
                        <span>{friend.name}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>

              {/* ── "지금 뭐해?" ── */}
              <section className="mr-card" aria-labelledby="quiet-heading">
                <h2 className="mr-card-title" id="quiet-heading">
                  {copy.quiet.heading}
                </h2>
                <ul className="mr-quiet-list" aria-hidden="true">
                  {copy.quiet.stickers.map((sticker) => (
                    <li key={sticker}>{sticker}</li>
                  ))}
                </ul>
                <p className="mr-quiet-body">
                  <strong>{copy.quiet.bodyStrong}</strong> <br />
                  {copy.quiet.body}
                </p>
              </section>

              {/* ── 몸짓 다섯 ── */}
              <section className="mr-card mr-signals" id="signals" aria-labelledby="signals-heading">
                <SignalPicker strings={copy.signals} />
              </section>

              {/* ── 캐릭터 소개 ── */}
              <section className="mr-card" id="friends" aria-labelledby="friends-heading">
                <h2 className="mr-card-title is-tight" id="friends-heading">
                  {copy.friends.heading}
                </h2>
                <p className="mr-card-sub mr-friends-sub">
                  <Lines text={copy.friends.sub} />
                </p>
                <ul className="mr-shelf">
                  {copy.friends.items.map((friend) => (
                    <li key={friend.id}>
                      <span className="mr-shelf-wall" aria-hidden="true" />
                      <img
                        src={`/assets/miniroom/shelf-${friend.id}.webp`}
                        alt=""
                        width={480}
                        height={480}
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="mr-shelf-name">
                        {friend.name}
                        <small>{friend.trait}</small>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* ── 시작하기 ── 순서가 곧 내용이라 번호를 단다 */}
              <section className="mr-card" id="start" aria-labelledby="start-heading">
                <h2 className="mr-card-title" id="start-heading">
                  {copy.start.heading}
                </h2>
                <ol className="mr-steps">
                  <li>
                    <span className="mr-step-num" aria-hidden="true">1</span>
                    <h3>{firstStep.title}</h3>
                    <p>
                      <Lines text={firstStep.body} />
                    </p>
                  </li>
                  <li>
                    <span className="mr-step-num" aria-hidden="true">2</span>
                    <h3>{codeStep.title}</h3>
                    <p>
                      <Lines text={codeStep.body} />
                    </p>
                    <div className="mr-ticket">
                      <code>{copy.start.codeSample}</code>
                      <span>{copy.start.codeNote}</span>
                    </div>
                  </li>
                  <li>
                    <span className="mr-step-num" aria-hidden="true">3</span>
                    <h3>{lastStep.title}</h3>
                    <p>
                      <Lines text={lastStep.body} />
                    </p>
                    <div className="mr-roster" role="img" aria-label={copy.start.roster.label}>
                      <div className="mr-roster-head">
                        <span>{copy.start.roster.room}</span>
                        <span>{copy.start.roster.count}</span>
                      </div>
                      <ul>
                        <li>
                          <Dot id="cat" />
                          <span className="mr-roster-who">
                            {copy.start.roster.me}
                            <span>{copy.friends.items[0].name}</span>
                          </span>
                        </li>
                        <li>
                          <Dot id="dog" />
                          <span className="mr-roster-who">
                            {copy.start.roster.friend}
                            <span>{copy.friends.items[1].name}</span>
                          </span>
                        </li>
                      </ul>
                    </div>
                  </li>
                </ol>
              </section>

              {/* ── 이 방의 규칙 ── */}
              <section className="mr-card" aria-labelledby="rules-heading">
                <h2 className="mr-card-title" id="rules-heading">
                  {copy.rules.heading}
                </h2>
                <dl className="mr-rules">
                  <div>
                    <dt>
                      <b>{copy.rules.members.big}</b>
                      {copy.rules.members.unit}
                    </dt>
                    <dd>{copy.rules.members.body}</dd>
                  </div>
                  <div>
                    <dt>
                      <b>{copy.rules.rooms.big}</b>
                      {copy.rules.rooms.unit}
                    </dt>
                    <dd>{copy.rules.rooms.body}</dd>
                  </div>
                  <div>
                    <dt>{copy.rules.mute.title}</dt>
                    <dd className="mr-mute">
                      <span>{copy.rules.mute.body}</span>
                      <span className="mr-sleep" aria-hidden="true">
                        <span className="mr-sleep-shadow" />
                        <img src="/assets/miniroom/sleep-dog.webp" alt="" width={480} height={480} loading="lazy" decoding="async" />
                        <svg viewBox="0 0 40 36" focusable="false">
                          <path d="M22 4h12l-12 13h12" />
                          <path d="M10 18h8l-8 9h8" />
                          <path d="M2 29h5l-5 5h5" />
                        </svg>
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt>{copy.rules.float.title}</dt>
                    <dd>
                      <Lines text={copy.rules.float.body} />
                    </dd>
                  </div>
                </dl>
              </section>

              {/* ── 처음 설치할 때 ── 히어로의 "넘기는 법 보기" 가 여기로 온다 */}
              <section className="mr-card" id="install" aria-labelledby="install-heading">
                <h2 className="mr-card-title is-tight" id="install-heading">
                  <Lines text={copy.install.heading} />
                </h2>
                <p className="mr-card-sub mr-install-sub">{copy.install.sub}</p>
                <div className="mr-guides">
                  <div className="mr-guide" id="guide-macos">
                    <h3>{copy.install.macos.title}</h3>
                    <ol>
                      {copy.install.macos.steps.map((step, index) => (
                        // 순서가 곧 내용이라 index 를 열쇠로 써도 흔들리지 않는다
                        <li key={index}>{renderStep(step)}</li>
                      ))}
                    </ol>
                  </div>
                  <div className="mr-guide" id="guide-windows">
                    <h3>{copy.install.windows.title}</h3>
                    <ol>
                      {copy.install.windows.steps.map((step, index) => (
                        <li key={index}>{renderStep(step)}</li>
                      ))}
                    </ol>
                  </div>
                </div>
              </section>

              {/* ── FAQ ── 여섯 개를 다 펼쳐 두면 길어서, 질문만 보이게 접어 둔다 */}
              <section className="mr-card" id="faq" aria-labelledby="faq-heading">
                <h2 className="mr-card-title" id="faq-heading">
                  {copy.faq.heading}
                </h2>
                <div className="mr-faq">
                  {copy.faq.items.map((item) => (
                    <details key={item.id} id={item.id}>
                      <summary>{item.question}</summary>
                      <p>{item.answer}</p>
                    </details>
                  ))}
                </div>
              </section>

              {/* ── 마지막 받기 칸 ── Linux 는 기획서대로 아직 앞세우지 않는다 */}
              <section className="mr-card mr-final" id="download" aria-labelledby="final-heading">
                <div className="mr-final-copy">
                  <h2 id="final-heading">
                    <Lines text={copy.final.heading} />
                  </h2>
                  <a className="mr-btn mr-btn-final" href={downloadHref}>
                    {copy.hero.download}
                  </a>
                  <p>
                    <Lines text={copy.final.note} />
                  </p>
                </div>
                <div className="mr-final-stage" aria-hidden="true">
                  <img src="/assets/miniroom/signal-sulk.webp" alt="" width={480} height={480} loading="lazy" decoding="async" />
                  <img src="/assets/miniroom/signal-heart.webp" alt="" width={480} height={480} loading="lazy" decoding="async" />
                  <img src="/assets/miniroom/signal-hop.webp" alt="" width={480} height={480} loading="lazy" decoding="async" />
                </div>
              </section>
            </div>
          </div>
        </main>

        <footer className="mr-footer">
          <a className="mr-footer-link" href={REPO_URL}>
            {copy.footer.github}
          </a>
          <a className="mr-footer-link" href={RELEASES_PAGE}>
            {copy.footer.releases}
          </a>
        </footer>
      </div>

      <DownloadButtons strings={copy.downloadStrings} />
    </div>
  )
}
