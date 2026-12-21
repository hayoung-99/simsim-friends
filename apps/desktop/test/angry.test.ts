/**
 * 버럭.
 *
 * 눈·붉음·떨림은 glb 의 `angry` 클립이 다 하므로 여기서 볼 것은 앱이 덧붙이는 둘이다.
 *
 * 1. **💢 말풍선** — 하트와 같은 판에 기호만 바꿔 얹었다. 뜨고, 두 번 불끈거리고, 동작이
 *    끝나기 전에 사라지는지. 그리고 다섯 종 모두 창 안에 들어오는지.
 * 2. **붉은 겹은 버럭 동안에만 그린다** — 다른 동작에서는 뼈로 머리 속에 접혀 있어 안
 *    보이지만, 그대로 두면 GPU 가 내내 그린다. 하루 종일 떠 있는 앱이라 이것이 곧
 *    배터리다 (CLAUDE.md "렌더 루프에 무언가 더할 때는 절전을 지난다").
 */

import { describe, it, expect } from 'vitest'
import {
  AnimationClip,
  Box3,
  Group,
  Mesh,
  MeshStandardMaterial,
  NumberKeyframeTrack,
  PerspectiveCamera,
  BoxGeometry,
  Vector3,
} from 'three'
import type * as THREE from 'three'
import { CHARACTERS } from '@simsim-friends/shared/characters'
import { createCritter, scaleToStandardHeight } from '../src/renderer/pet/critter'
import { PET_CAMERA } from '../src/renderer/pet/scene'
import { createAngerBubble } from '../src/renderer/pet/toy-bubble'
import { createMascotAnimator } from '../src/renderer/pet/mascot'
import type { Mascot } from '../src/renderer/pet/mascot'
import { PET_BASE_SIZE } from '../src/main/pet-size'

/** delta 초씩 잘게 나누어 seconds 만큼 진행시킨다 */
function run(thing: { update: (delta: number) => void }, seconds: number, step = 1 / 60) {
  for (let elapsed = 0; elapsed < seconds; elapsed += step) thing.update(step)
}

function bubbleOn(spec: (typeof CHARACTERS)[number]) {
  const critter = createCritter(spec)
  const stand = new Group()
  stand.rotation.y = PET_CAMERA.yaw
  stand.scale.setScalar(scaleToStandardHeight(critter))
  stand.add(critter.root)
  const unit = critter.height * scaleToStandardHeight(critter)
  return { stand, bubble: createAngerBubble(stand, unit) }
}

const opacityOf = (object: THREE.Object3D) =>
  ((object as THREE.Mesh).material as THREE.MeshStandardMaterial).opacity

describe('💢 말풍선', () => {
  const [spec] = CHARACTERS

  it('신호를 받자마자가 아니라 붉음이 오르는 동안 뜬다', () => {
    const { bubble } = bubbleOn(spec)
    bubble.burst()
    run(bubble, 0.1)
    expect(bubble.showing).toBe(true)
    expect(bubble.object.visible).toBe(false)
    run(bubble, 0.3)
    expect(bubble.object.visible).toBe(true)
  })

  it('뜬 뒤 두 번 불끈거린다', () => {
    const { bubble } = bubbleOn(spec)
    bubble.burst()
    let beats = 0
    let rising = false
    let previous = 1
    for (let t = 0; t < 1.7; t += 1 / 120) {
      bubble.update(1 / 120)
      const scale = bubble.symbol.scale.x
      if (scale > previous + 1e-6 && !rising) {
        rising = true
        beats += 1
      } else if (scale < previous - 1e-6) {
        rising = false
      }
      previous = scale
    }
    expect(beats).toBe(2)
  })

  it('동작(1.7초)이 끝나기 전에 사라지고, 기호 크기는 제자리다', () => {
    const { bubble } = bubbleOn(spec)
    bubble.burst()
    run(bubble, 1.65)
    expect(bubble.showing).toBe(false)
    expect(bubble.object.visible).toBe(false)
    expect(bubble.symbol.scale.x).toBeCloseTo(1, 5)
  })

  it('사라지기 직전에는 흐려져 있다 — 뚝 끊기지 않는다', () => {
    const { bubble } = bubbleOn(spec)
    bubble.burst()
    run(bubble, 1.5)
    expect(bubble.object.visible).toBe(true)
    expect(opacityOf(bubble.symbol)).toBeLessThan(0.5)
  })

  it('되돌리면 장면에서 빠진다', () => {
    const { stand, bubble } = bubbleOn(spec)
    bubble.dispose()
    expect(stand.children).not.toContain(bubble.object)
  })
})

describe('💢 말풍선이 캐릭터 창 안에 들어온다', () => {
  /** 불끈거리는 동안 가장 크게 부푼 순간까지 포함해, 말풍선 상자를 화면 좌표로 잰다 */
  function widestReach(spec: (typeof CHARACTERS)[number]) {
    const { stand, bubble } = bubbleOn(spec)
    const camera = new PerspectiveCamera(
      PET_CAMERA.fov,
      PET_BASE_SIZE.width / PET_BASE_SIZE.height,
      0.1,
      50,
    )
    camera.position.set(...PET_CAMERA.position)
    camera.lookAt(...PET_CAMERA.target)
    camera.updateMatrixWorld(true)

    let top = -Infinity
    let side = 0
    bubble.burst()
    for (let t = 0; t < 1.6; t += 1 / 30) {
      bubble.update(1 / 30)
      if (!bubble.object.visible) continue
      stand.updateMatrixWorld(true)
      const box = new Box3().setFromObject(bubble.object)
      for (const x of [box.min.x, box.max.x]) {
        for (const y of [box.min.y, box.max.y]) {
          for (const z of [box.min.z, box.max.z]) {
            const point = new Vector3(x, y, z).project(camera)
            top = Math.max(top, point.y)
            side = Math.max(side, Math.abs(point.x))
          }
        }
      }
    }
    return { top, side }
  }

  it.each(CHARACTERS)('$key — 꼭대기도 옆도 잘리지 않는다', (spec) => {
    // 1 이 창 가장자리다. 하트(`shy.test.ts`)와 같이 0.94 로 여유를 남긴다.
    const { top, side } = widestReach(spec)
    expect(top).toBeLessThan(0.94)
    expect(side).toBeLessThan(0.94)
  })
})

describe('붉은 겹은 버럭 동안에만 그린다', () => {
  /** glb 대신 이름만 맞춘 가짜 모델 — 겹 하나와 몸 하나, 그리고 idle·angry·sulk 클립 */
  function fakeMascot(): Mascot {
    const model = new Group()
    const body = new Mesh(new BoxGeometry(), new MeshStandardMaterial())
    body.name = 'cat_tripo'
    const rage = new Mesh(new BoxGeometry(), new MeshStandardMaterial())
    rage.name = 'cat_rage0'
    model.add(body, rage)
    const clip = (name: string, duration: number) =>
      new AnimationClip(name, duration, [
        new NumberKeyframeTrack('cat_tripo.position[y]', [0, duration], [0, 0]),
      ])
    const root = new Group()
    root.add(model)
    return {
      root,
      model,
      height: 1,
      clips: [clip('idle', 2), clip('angry', 1.7), clip('sulk', 1.7)],
    }
  }
  const rageOf = (mascot: Mascot) => mascot.model.getObjectByName('cat_rage0')!

  it('불러온 순간에는 꺼져 있고 그림자도 드리우지 않는다', () => {
    const mascot = fakeMascot()
    createMascotAnimator(mascot)
    expect(rageOf(mascot).visible).toBe(false)
    expect(rageOf(mascot).castShadow).toBe(false)
  })

  it('버럭이 시작되면 켜지고, 끝나 가만히로 돌아가면 다시 꺼진다', () => {
    const mascot = fakeMascot()
    const animator = createMascotAnimator(mascot)
    animator.angry()
    expect(rageOf(mascot).visible).toBe(true)
    expect(animator.isAngry).toBe(true)

    run(animator, 1.0)
    expect(rageOf(mascot).visible).toBe(true)

    // 1.7초에 끝나고 0.2초 동안 가만히로 섞여 돌아간다
    run(animator, 1.2)
    expect(animator.isAngry).toBe(false)
    expect(rageOf(mascot).visible).toBe(false)
  })

  it('버럭 도중에 다른 신호가 오면 섞여 빠져나간 뒤 꺼진다 — 켜진 채 남지 않는다', () => {
    const mascot = fakeMascot()
    const animator = createMascotAnimator(mascot)
    animator.angry()
    run(animator, 0.5)
    animator.stop()
    animator.sulk()
    run(animator, 0.4)
    expect(rageOf(mascot).visible).toBe(false)
  })

  it('다른 신호만 오갈 때는 한 번도 켜지지 않는다', () => {
    const mascot = fakeMascot()
    const animator = createMascotAnimator(mascot)
    animator.sulk()
    for (let t = 0; t < 2; t += 1 / 60) {
      animator.update(1 / 60)
      expect(rageOf(mascot).visible).toBe(false)
    }
  })
})
