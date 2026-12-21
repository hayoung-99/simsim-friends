/**
 * 받는 쪽 캐릭터 곁에 잠깐 떴다 사라지는 **기호가 든 말풍선**.
 * 수줍음(하트)과 버럭(💢) 이 쓴다.
 *
 * 글자를 띄우는 `bubble.ts` 와는 다른 것이다. 저쪽은 화면 위에 얹은 평면(DOM)이고
 * *내가* 캐릭터를 누를 때 *내* 화면에 뜨는 "콕콕!" 이다. 이것은 **받는 쪽** 연출이라
 * 캐릭터와 **같은 세상에** 있어야 붙어 보인다 — 그래서 3D 이고, 캐릭터와 같은
 * 장난감 질감이며, 캐릭터가 담긴 그룹에 붙어 크기 조절을 그대로 따라간다.
 *
 * 판·질감·나타났다 사라지는 규칙은 하나이고 **안에 든 기호만 갈아 끼운다.** 하트 하나뿐일
 * 때는 이 틀을 만들지 않았는데, 둘째(💢)가 생기면서 판을 두 벌로 베끼는 대신 나눴다 —
 * 판 모양을 고칠 때 한 곳만 고치면 된다. 잠잘 때의 Z 말풍선(`sleep-bubble.ts`)은 상태라
 * 계속 떠 있는 것이어서 따로 둔다.
 *
 * 나타났다 사라지는 규칙은 `greet.ts`·`puff.ts` 와 같다. 다만 이것은 한 번에 하나만
 * 뜨므로 여럿을 들고 있지 않고 하나를 켰다 껐다 한다.
 */

import * as THREE from 'three'

/** 말풍선 판의 크림색. 캐릭터 뒤에서도 하트가 또렷하게 보이는 바탕이 되어야 한다. */
const PLATE_COLOR = 0xfffaf2
/** 하트의 붉은 분홍. 볼에 번지는 붉음(`critter.ts` 의 `BLUSH_COLOR`)과 같은 계열이다. */
const HEART_COLOR = 0xf4667f

/** 💢 의 빨강. 볼 붉힘의 다홍보다 짙다 — 수줍음과 짜증은 다른 감정이라 색도 가른다 */
const ANGER_COLOR = 0xe5392c

/** 말풍선이 떠 있는 시간(초). 동작(1.7초)이 끝나기 전에 사라져야 한다. */
const LIFE = 1.34
/**
 * 하트는 팔이 올라오기 시작한 뒤에 뜬다(초).
 *
 * `SHY_UNIT` 은 0.22초에 팔이 모이기 시작해 0.44초에 배 앞에서 만난다. 그 사이에
 * 떠야 **팔을 모은 것 때문에 말풍선이 생긴 것**으로 읽힌다. 처음부터 띄우면 둘이
 * 따로 노는 두 가지 일이 된다.
 */
const HEART_DELAY = 0.3
/**
 * 💢 는 붉음이 턱에서 눈 아래까지 차오르는 동안 뜬다(초).
 *
 * glb 의 `angry` 는 0.13초에 턱이 붉어지기 시작해 0.65초 무렵 이마까지 찬다. 붉음이 한창
 * 오를 때 떠야 **얼굴이 달아오른 것과 말풍선이 한 일**로 읽힌다.
 */
const ANGER_DELAY = 0.25
/** 💢 가 불끈거리는 횟수와 세기. 뜬 뒤 짧게 두 번 뛰는 것이 짜증의 박동이다 */
const ANGER_BEATS = 2
const ANGER_BEAT_SCALE = 0.18

/**
 * 말풍선이 뜨는 자리 [옆으로, 가운데 높이] (캐릭터 키 기준 비율).
 *
 * **머리 한가운데가 아니라 한쪽으로 비켜 세운다.** 가운데에 두었더니 귀가 긴 저스트 버니
 * 에서 두 귀 사이에 끼어, 떠 있는 말풍선이 아니라 귀에 붙은 판으로 보였다. 비켜
 * 세우면 다섯 종 모두 머리 곁에 뜬다. 머리 한쪽이 비고 반대쪽이 차면 창 안이
 * 좌우로 균형을 잡는다 (인사 짝대기와 같은 판단이다).
 */
const SPOT: [number, number] = [-0.32, 1.16]
/** 말풍선 판의 지름 (캐릭터 키 기준 비율) */
const PLATE_SIZE = 0.34

const isMesh = (object: THREE.Object3D): object is THREE.Mesh =>
  (object as THREE.Mesh).isMesh === true

const materialOf = (mesh: THREE.Mesh) => mesh.material as THREE.MeshStandardMaterial

function toy(color: number) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.42,
    metalness: 0,
    transparent: true,
    opacity: 1,
  })
}

/**
 * 하트.
 *
 * 공 둘과 뒤집은 고깔로 만들어 봤더니 **깔때기**로 보였다 — 공 사이가 벌어져 위가
 * 뚫리고, 고깔의 둥근 면이 하트의 뾰족한 아래를 뭉갠다. 그래서 윤곽을 곡선으로 그려
 * 얇게 밀어내고 모서리를 둥글린다. 실루엣이 보장되니 작게 있어도 하트로 읽힌다.
 */
function buildHeart(size: number) {
  const shape = new THREE.Shape()
  // 아래 숫자는 가로 2.2 · 세로 1.9 짜리 하트다. 마지막에 크기를 맞춰 줄인다.
  shape.moveTo(0.5, 0.5)
  shape.bezierCurveTo(0.5, 0.5, 0.4, 0, 0, 0)
  shape.bezierCurveTo(-0.6, 0, -0.6, 0.7, -0.6, 0.7)
  shape.bezierCurveTo(-0.6, 1.1, -0.3, 1.54, 0.5, 1.9)
  shape.bezierCurveTo(1.2, 1.54, 1.6, 1.1, 1.6, 0.7)
  shape.bezierCurveTo(1.6, 0.7, 1.6, 0, 1.0, 0)
  shape.bezierCurveTo(0.7, 0, 0.5, 0.5, 0.5, 0.5)

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.3,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.12,
    bevelSegments: 3,
    curveSegments: 12,
  })
  geometry.center()
  // 그린 하트는 뾰족한 끝이 위를 보고 있다
  geometry.rotateZ(Math.PI)
  const scale = size / 2.2
  geometry.scale(scale, scale, scale)

  return new THREE.Mesh(geometry, toy(HEART_COLOR))
}

/**
 * 💢 (짜증).
 *
 * 네 귀퉁이에 하나씩, **꼭짓점이 한가운데를 향해 꺾인 굵은 획** 넷이다. 획 사이가
 * 십자로 비어 있어야 💢 로 읽힌다. 획은 가운데가 불룩하고 양 끝이 둥글게 가늘어진다 —
 * 같은 굵기로 두면 그냥 네모난 괄호처럼 보인다.
 *
 * 그림을 따라 그리지 않고 곡선 둘로 획 하나를 정한다. 안쪽 곡선은 한가운데 가까이 꺾이고,
 * 바깥 곡선은 조금 멀리 꺾여, 둘 사이가 획의 몸통이 된다.
 */
function buildAnger(size: number) {
  const shapes: THREE.Shape[] = []
  for (let quarter = 0; quarter < 4; quarter += 1) {
    const angle = (quarter * Math.PI) / 2
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    // 첫째 사분면의 획을 그리고 90° 씩 돌려 넷을 만든다
    const at = (x: number, y: number): [number, number] => [x * cos - y * sin, x * sin + y * cos]
    const shape = new THREE.Shape()
    shape.moveTo(...at(0.12, 0.95))
    shape.quadraticCurveTo(...at(0.12, 0.12), ...at(0.95, 0.12)) // 안쪽 — 한가운데 가까이 꺾인다
    shape.quadraticCurveTo(...at(1.08, 0.24), ...at(0.95, 0.36)) // 끝을 둥글게
    shape.quadraticCurveTo(...at(0.4, 0.4), ...at(0.36, 0.95)) // 바깥 — 불룩한 몸통
    shape.quadraticCurveTo(...at(0.24, 1.08), ...at(0.12, 0.95))
    shapes.push(shape)
  }

  const geometry = new THREE.ExtrudeGeometry(shapes, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3,
    curveSegments: 10,
  })
  geometry.center()
  // 획 사이 틈이 ✕ 로 지나가게 45° 돌려 세운다. 획 넷이 같은 모양이라 90° 를 돌리면
  // 그대로이고, 45° 가 틈의 방향을 바꾸는 유일한 기울기다 (12-21 사용자 요청)
  geometry.rotateZ(Math.PI / 4)
  // 위 숫자는 가로세로 2.16 짜리다
  const scale = size / 2.16
  geometry.scale(scale, scale, scale)

  return new THREE.Mesh(geometry, toy(ANGER_COLOR))
}

/**
 * 둥근 판 하나와 아래로 뻗는 꼬리.
 *
 * 만화식 구름(∘∘∘)이 아니라 판이다 — 280px 짜리 창에서 구름은 덩어리로 뭉개져
 * 무엇인지 알아볼 수 없다.
 */
function buildPlate(size: number) {
  const group = new THREE.Group()
  const mat = toy(PLATE_COLOR)

  const plate = new THREE.Mesh(new THREE.SphereGeometry(size * 0.5, 22, 16), mat)
  plate.scale.set(1.12, 1, 0.34) // 납작한 알약
  group.add(plate)

  // 꼬리: 판 아래에서 머리 쪽으로 떨어지는 작은 방울
  const tail = new THREE.Mesh(new THREE.SphereGeometry(size * 0.13, 14, 10), mat)
  tail.scale.set(1, 1.1, 0.34)
  // 꼬리는 머리 쪽(안쪽)을 향해 떨어진다
  tail.position.set(size * 0.2, -size * 0.44, 0)
  group.add(tail)

  return group
}

/**
 * @param parent 캐릭터가 담긴 그룹
 * @param unit 캐릭터 키 (월드 단위)
 *
 * **자리를 종마다 따로 재지 않는다.** 다섯 종을 같은 높이로 맞춰 세우기 때문에
 * (`scaleToStandardHeight`) 발바닥이 0, 꼭대기가 `unit` 이다. 그래서 키 기준 비율
 * 하나면 다섯 종에 모두 맞는다.
 */
export function createHeartBubble(parent: THREE.Object3D, unit: number) {
  return createToyBubble(parent, unit, {
    symbol: buildHeart(unit * PLATE_SIZE * 0.52),
    delay: HEART_DELAY,
  })
}

/** 버럭 — 💢 가 든 말풍선. 하트와 같은 자리에 뜨고, 뜬 뒤 두 번 불끈거린다 */
export function createAngerBubble(parent: THREE.Object3D, unit: number) {
  return createToyBubble(parent, unit, {
    symbol: buildAnger(unit * PLATE_SIZE * 0.5),
    delay: ANGER_DELAY,
    beats: ANGER_BEATS,
  })
}

/**
 * 판에 기호 하나를 얹은 말풍선.
 *
 * @param beats 다 튀어나온 뒤 기호가 불끈거리는 횟수. 0 이면 가만히 떠 있다
 */
function createToyBubble(
  parent: THREE.Object3D,
  unit: number,
  { symbol, delay, beats = 0 }: { symbol: THREE.Mesh; delay: number; beats?: number },
) {
  const size = unit * PLATE_SIZE
  const group = new THREE.Group()
  group.add(buildPlate(size))

  symbol.position.z = size * 0.14
  group.add(symbol)

  group.position.set(unit * SPOT[0], unit * SPOT[1], unit * 0.12)
  group.visible = false
  parent.add(group)

  const baseY = group.position.y

  /** 음수인 동안은 아직 나오지 않은 상태. null 이면 떠 있지 않다. */
  let age: number | null = null

  function burst() {
    age = -delay
  }

  function update(delta: number) {
    if (age === null) return
    age += delta

    if (age < 0) return
    if (age >= LIFE) {
      age = null
      group.visible = false
      return
    }

    const t = age / LIFE
    group.visible = true

    // 톡 튀어나왔다가 끝에서 흐려진다. 뜨는 동안 아주 조금 오르내려 살아 있게 둔다.
    const pop = t < 0.16 ? t / 0.16 : 1
    const fade = t < 0.72 ? 1 : 1 - (t - 0.72) / 0.28
    const overshoot = pop < 1 ? Math.sin(pop * Math.PI) * 0.12 : 0
    group.scale.setScalar(0.35 + pop * 0.65 + overshoot)
    group.position.y = baseY + Math.sin(t * Math.PI * 3) * unit * 0.012
    // 불끈거림은 다 튀어나온 뒤부터 흐려지기 전까지 — 그 사이를 박동 수만큼 나눠 뛴다
    const beat = beats > 0 && t >= 0.16 && t < 0.72 ? (t - 0.16) / 0.56 : null
    symbol.scale.setScalar(
      beat === null ? 1 : 1 + Math.max(0, Math.sin(beat * beats * Math.PI * 2)) ** 2 * ANGER_BEAT_SCALE,
    )

    group.traverse((child) => {
      if (isMesh(child)) materialOf(child).opacity = fade
    })
  }

  function dispose() {
    group.removeFromParent()
    group.traverse((child) => {
      if (isMesh(child)) {
        child.geometry.dispose()
        materialOf(child).dispose()
      }
    })
  }

  return {
    burst,
    update,
    dispose,
    /** 말풍선 덩어리. 창에 들어오는지 재는 검사가 쓴다 */
    object: group,
    /** 안에 든 기호. 불끈거림을 재는 검사가 쓴다 */
    symbol,
    /** 지금 떠 있는지. 절전 판정이 쓴다 */
    get showing() {
      return age !== null
    },
    /** 말풍선까지 포함한 꼭대기 높이 (월드 단위). 창에 들어오는지 재는 검사가 쓴다 */
    get top() {
      return baseY + size * 0.5
    },
  }
}
