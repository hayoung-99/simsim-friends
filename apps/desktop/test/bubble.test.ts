/**
 * 글자 말풍선("콕콕!")이 창 밖으로 잘리지 않는가.
 *
 * 캐릭터를 가장 작게 줄이면 창이 70px 남짓이 된다. 말풍선 배율에는 글씨가 읽히도록
 * 하한이 있어서, 영어 "NUDGE NUDGE!" 처럼 긴 문구는 창보다 넓어졌고 그때 왼쪽이
 * 통째로 잘렸다. 그래서 창보다 넓을 때만 들어갈 만큼 더 줄인다.
 *
 * 테스트 환경에는 DOM 이 없으므로, 말풍선이 읽는 것(크기·창 너비)과 쓰는 것(left·top·
 * 배율)만 흉내 낸 가짜 요소로 계산만 본다.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createBubble } from '../src/renderer/pet/bubble'

const EDGE = 6

/** 배율을 씌우기 전 크기가 `width × height` 인 말풍선 요소 */
function fakeElement(width: number, height = 30) {
  const props = new Map<string, string>()
  const style = {
    left: '',
    top: '',
    setProperty: (name: string, value: string) => void props.set(name, value),
  }
  const element = {
    offsetWidth: width,
    offsetHeight: height,
    style,
    dataset: {} as Record<string, string>,
    textContent: '',
    getBoundingClientRect: () => ({}),
  }
  return {
    element: element as unknown as HTMLElement,
    /** 실제로 씌운 배율 (CSS 기본값은 1) */
    scale: () => Number(props.get('--bubble-scale') ?? 1),
    /** 눈에 보이는 말풍선의 왼쪽·오른쪽 끝 (가운데 기준으로 놓인다) */
    edges() {
      const half = (width * this.scale()) / 2
      const center = parseFloat(style.left)
      return { left: center - half, right: center + half }
    },
  }
}

describe('글자 말풍선', () => {
  const original = (globalThis as { window?: unknown }).window

  function setWindowWidth(innerWidth: number) {
    ;(globalThis as { window?: unknown }).window = { innerWidth }
  }

  beforeEach(() => setWindowWidth(260))
  afterEach(() => {
    ;(globalThis as { window?: unknown }).window = original
  })

  it('창에 들어가면 받은 배율 그대로 쓴다', () => {
    const fake = fakeElement(100)
    const bubble = createBubble(fake.element)
    bubble.setScale(0.8)
    bubble.placeAbove({ centerX: 130, top: 120 })

    expect(fake.scale()).toBe(0.8)
    expect(fake.edges().left).toBeCloseTo(130 - 40)
  })

  it('창보다 넓으면 들어갈 만큼 줄여서 양쪽 다 창 안에 둔다', () => {
    // 가장 작은 창(70px)에 배율 하한 0.55 로 "NUDGE NUDGE!" (약 128px) 을 얹은 경우.
    // 그대로면 70px 남짓한 말풍선이 창 안쪽 58px 에 들어가지 않는다.
    setWindowWidth(70)
    const fake = fakeElement(128)
    const bubble = createBubble(fake.element)
    bubble.setScale(0.55)
    bubble.placeAbove({ centerX: 35, top: 40 })

    const { left, right } = fake.edges()
    expect(fake.scale()).toBeLessThan(0.55)
    expect(left).toBeGreaterThanOrEqual(EDGE - 0.001)
    expect(right).toBeLessThanOrEqual(70 - EDGE + 0.001)
  })

  it('문구가 짧아지면 다시 받은 배율로 돌아온다', () => {
    setWindowWidth(70)
    const fake = fakeElement(128)
    const bubble = createBubble(fake.element)
    bubble.setScale(0.55)
    bubble.placeAbove({ centerX: 35, top: 40 })
    expect(fake.scale()).toBeLessThan(0.55)

    // "콕콕!" 처럼 짧은 문구로 바뀐 경우
    ;(fake.element as unknown as { offsetWidth: number }).offsetWidth = 60
    bubble.show('콕콕!')
    expect(fake.scale()).toBe(0.55)
  })

  it('창을 키우면 줄였던 것을 푼다', () => {
    setWindowWidth(70)
    const fake = fakeElement(128)
    const bubble = createBubble(fake.element)
    bubble.setScale(0.55)
    bubble.placeAbove({ centerX: 35, top: 40 })

    setWindowWidth(260)
    bubble.placeAbove({ centerX: 130, top: 120 })
    expect(fake.scale()).toBe(0.55)
  })
})
