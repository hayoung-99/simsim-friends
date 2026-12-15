'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import type { Copy } from '../lib/copy'

/**
 * 미니룸 두 칸 — 내 화면의 고양이를 누르면 친구 화면의 강아지가 춤춘다. 이 페이지의 첫 장면이다.
 *
 * **서버가 그린 첫 HTML 은 가만히 있는 장면이다.** 스크립트가 늦거나 실패해도 두 칸과 고양이 · 강아지 그림,
 * "동물 캐릭터를 눌러 보세요!" 말풍선이 그대로 보인다(누르면 아무 일도 없을 뿐).
 *
 * 움직임은 전부 CSS 키프레임이 하고(`miniroom.css` 의 "누르면 도는 것들") React 는 누를 때 한 번 다시 그린다.
 * 렌더 루프 · `requestAnimationFrame` 은 쓰지 않는다. 시간은 CSS 와 **짝**이다 — 아래 `PLAY_MS` 는 CSS 의
 * 가장 긴 연출(강아지 1.05초 뒤 1.67초)이 끝난 뒤 말풍선이 돌아오는 때이고, 스프라이트 칸 수는 촬영 도구와
 * 짝이다(`apps/desktop/src/renderer/landing-studio/studio.ts`).
 */

/** 누른 뒤 말풍선이 돌아오기까지. 시안의 3430ms 를 그대로 쓴다 */
const PLAY_MS = 3430

const SPRITES = ['/assets/miniroom/sprite-cat-poke.webp', '/assets/miniroom/sprite-dog-dance.webp']

/**
 * 방 한 칸의 그림(벽 둘 · 바닥). 패턴 이름이 두 칸에서 겹치지 않게 접두어를 받는다.
 * 속성으로만 칠한다 — `style` 은 CSP 가 버린다.
 */
function RoomArt({ id, kind }: { id: string; kind: 'pink' | 'green' }) {
  const wall = `${id}-wall`
  const floor = `${id}-floor`
  return (
    <svg className="mr-room-art" viewBox="0 0 430 430" aria-hidden="true" focusable="false">
      <defs>
        {kind === 'pink' ? (
          <>
            <pattern id={wall} width="18" height="18" patternUnits="userSpaceOnUse">
              <rect width="18" height="18" fill="#fbe6ec" />
              <circle cx="9" cy="9" r="2.4" fill="#f4cdda" />
            </pattern>
            <pattern id={floor} width="28" height="14" patternUnits="userSpaceOnUse" patternTransform="skewX(-30)">
              <rect width="28" height="14" fill="#ddb184" />
              <rect width="28" height="1.5" fill="#c99a6a" />
            </pattern>
          </>
        ) : (
          <>
            <pattern id={wall} width="20" height="20" patternUnits="userSpaceOnUse">
              <rect width="20" height="20" fill="#e4f1d9" />
              <path d="M0 10h20M10 0v20" stroke="#cfe4bd" strokeWidth="2" />
            </pattern>
            <pattern id={floor} width="26" height="26" patternUnits="userSpaceOnUse">
              <rect width="26" height="26" fill="#f2e2bd" />
              <rect width="13" height="13" fill="#e6cf9c" />
              <rect x="13" y="13" width="13" height="13" fill="#e6cf9c" />
            </pattern>
          </>
        )}
      </defs>
      <polygon points="215,40 405,135 405,300 215,205" fill={kind === 'pink' ? '#f6d6e0' : '#d4e9c4'} />
      <polygon points="25,135 215,40 215,205 25,300" fill={`url(#${wall})`} />
      <polygon points="25,300 215,205 405,300 215,395" fill={`url(#${floor})`} />
      <polyline points="25,300 215,395 405,300" fill="none" stroke="#b78a61" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  )
}

function Note() {
  return (
    <svg viewBox="0 0 20 24" aria-hidden="true" focusable="false">
      <path d="M8 18.5V4.2l10-2.7v13.2" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      <ellipse cx="5" cy="19" rx="4" ry="3.2" fill="currentColor" />
      <ellipse cx="15" cy="15.6" rx="4" ry="3.2" fill="currentColor" />
    </svg>
  )
}

export function MiniRoomDemo({ strings }: { strings: Copy['room'] }) {
  /** 누른 횟수. 연달아 누르면 이 값이 바뀌어 같은 요소를 새로 붙이므로 연출이 처음부터 다시 돈다 */
  const [run, setRun] = useState(0)
  const [playing, setPlaying] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    // 스프라이트는 그 요소가 처음 붙을 때(첫 누름)야 받기 시작하므로, 그대로 두면 첫 누름에 빈 칸이 0.2초쯤 보인다.
    // 한가한 때 미리 받아 둔다. CSP `img-src 'self'` 안이다.
    const warm = () => {
      for (const src of SPRITES) new Image().src = src
    }
    // `requestIdleCallback` 을 변수에 담아 부르면 `this` 를 잃어 오류가 난다 — 그대로 `window.` 로 부른다
    const hasIdle = typeof window.requestIdleCallback === 'function'
    const handle = hasIdle ? window.requestIdleCallback(warm) : window.setTimeout(warm, 1500)
    return () => {
      if (hasIdle) window.cancelIdleCallback(handle)
      else window.clearTimeout(handle)
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])

  const poke = () => {
    if (timer.current) clearTimeout(timer.current)
    setRun((count) => count + 1)
    setPlaying(true)
    timer.current = setTimeout(() => setPlaying(false), PLAY_MS)
  }

  return (
    <>
      <div className="mr-rooms">
        <div className="mr-room-cell">
          <span className="mr-tag">{strings.mine}</span>
          <RoomArt id="mr-mine" kind="pink" />
          <button type="button" className="mr-cat" onClick={poke} aria-label={strings.pokeLabel}>
            <span className="mr-cat-ring" aria-hidden="true" />
            {playing ? (
              <Fragment key={run}>
                <img className="mr-still mr-hide-cat" src="/assets/miniroom/still-cat.webp" alt="" width={480} height={480} />
                <span className="mr-sprite mr-sprite-cat" aria-hidden="true" />
              </Fragment>
            ) : (
              <img className="mr-still mr-still-cat" src="/assets/miniroom/still-cat.webp" alt="" width={480} height={480} />
            )}
          </button>
          {!playing && <p className="mr-hint">{strings.hint}</p>}
        </div>

        <div className="mr-room-cell">
          <span className="mr-tag">{strings.friend}</span>
          <RoomArt id="mr-friend" kind="green" />
          <div className="mr-dog" aria-hidden="true">
            {playing ? (
              <Fragment key={run}>
                <img className="mr-still mr-hide-dog" src="/assets/miniroom/still-dog.webp" alt="" width={480} height={480} />
                <span className="mr-sprite mr-sprite-dog" />
                <span className="mr-note mr-note-a">
                  <Note />
                </span>
                <span className="mr-note mr-note-b">
                  <Note />
                </span>
              </Fragment>
            ) : (
              <img className="mr-still" src="/assets/miniroom/still-dog.webp" alt="" width={480} height={480} />
            )}
          </div>
          {playing && (
            <span key={run} className="mr-chip" aria-hidden="true">
              {strings.chip}
            </span>
          )}
        </div>

        <div className="mr-arc" aria-hidden="true">
          <svg viewBox="0 0 100 60" preserveAspectRatio="none" focusable="false">
            <path
              d="M0 58 Q50 -56 100 58"
              fill="none"
              stroke="#d98558"
              strokeWidth="2.5"
              strokeDasharray="2 8"
              strokeLinecap="round"
              opacity="0.55"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {playing && (
            <span key={run} className="mr-sx">
              <span className="mr-sy" />
            </span>
          )}
        </div>
      </div>
      {/* 낭독기에게도 알린다. 눈으로 보는 칩(`aria-hidden`)과 같은 문장이다 */}
      <p className="visually-hidden" aria-live="polite">
        {playing ? strings.chip : ''}
      </p>
    </>
  )
}
