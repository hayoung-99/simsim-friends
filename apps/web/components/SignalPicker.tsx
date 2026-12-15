'use client'

import { useState } from 'react'
import type { Copy, SignalId } from '../lib/copy'
import { Lines } from './Lines'

/**
 * 몸짓 다섯 고르기. 왼쪽 목록에서 하나를 고르면 오른쪽 무대의 그림과 알약 문장이 바뀐다.
 *
 * 서버가 그린 첫 HTML 은 '콕' 이 골라진 모습이다. 스크립트가 없으면 고를 수 없을 뿐 칸은 멀쩡하다.
 * 그림 다섯 장을 **모두** 그려 두고 고른 것만 보인다(`hidden`). 장마다 10KB 안팎이라 처음부터 받아도 가볍고,
 * 고를 때 그림이 늦게 오는 일이 없다. `loading="lazy"` 를 쓰지 않는 것도 그래서다 — 숨긴 그림은 lazy 면
 * 고를 때까지 받지 않는다.
 *
 * 이 파일은 칸의 왼쪽 열(제목 · 설명 · 목록)과 오른쪽 무대를 **둘 다** 그린다 — 둘이 상태를 나누기 때문이다.
 * 고른 것은 `aria-pressed` 로 칠한다(`miniroom.css` 의 `.mr-pick[aria-pressed='true']`).
 */
export function SignalPicker({ strings }: { strings: Copy['signals'] }) {
  const [picked, setPicked] = useState<SignalId>('poke')
  const current = strings.items.find((item) => item.id === picked) ?? strings.items[0]

  return (
    <>
      <div>
        <h2 id="signals-heading" className="mr-card-title is-tight">
          <Lines text={strings.heading} />
        </h2>
        <p className="mr-card-sub">{strings.sub}</p>
        <div className="mr-picker" role="group" aria-label={strings.pickerLabel}>
          {strings.items.map((item) => (
            <button
              key={item.id}
              type="button"
              className="mr-pick"
              aria-pressed={item.id === picked}
              onClick={() => setPicked(item.id)}
            >
              <b>{item.name}</b>
              <span>{item.meaning}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="mr-stage">
        {strings.items.map((item) => (
          <img
            key={item.id}
            src={`/assets/miniroom/signal-${item.id}.webp`}
            alt={item.alt}
            width={480}
            height={480}
            hidden={item.id !== picked}
          />
        ))}
        <span className="mr-pill">{current.motion}</span>
      </div>
    </>
  )
}
