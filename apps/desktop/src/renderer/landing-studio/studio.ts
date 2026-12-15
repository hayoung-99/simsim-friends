/**
 * 랜딩의 캐릭터 그림을 찍는 화면. `scripts/make-landing-images.js` 가 이걸 띄워 결과를 받아 간다.
 * 앱 동작과는 무관하다 — 배포본에는 들어가지 않는다(package.json 의 files 참고).
 *
 *   npm run landing-images
 *
 * 썸네일 화면(`thumbnail-studio`)과 같은 방식이다. glb 를 숨긴 창에서 세워 WebP 로 뜨고,
 * 개발할 때 한 번 찍어 `apps/web/public/assets/miniroom/` 에 커밋한다. 웹에서 three.js 와
 * glb(장당 ~3MB)를 돌리지 않으려는 것이다.
 *
 * **스프라이트 시트는 CSS 와 짝이다.** `apps/web/app/miniroom.css` 의 `.mr-sprite-cat` 은 6×6 칸을
 * 1.2초에, `.mr-sprite-dog` 는 5×5 칸을 0.8333초에 넘긴다. 칸 수는 클립 길이를 30fps 로 센 것이라
 * glb 를 고쳐 길이가 바뀌면 여기서 멈춰 세운다 — 그러면 CSS 의 `steps()` 와 시간도 함께 고친다.
 */

import * as THREE from 'three'
import { CHARACTERS } from '@simsim-friends/shared/characters'
import { loadMascot, disposeMascot, scaleMascot, type Mascot } from '../pet/mascot'
import { PET_CAMERA, addLighting, createShadowCatcher } from '../pet/scene'

/*
 * ── 카메라 ──
 * 방 카메라는 앱 캐릭터 창의 구도(`PET_CAMERA`)를 정사각으로 쓴다. 위로 여백이 넉넉해 폴짝과 춤이
 * 잘리지 않고, 앱에서 보이는 각도 그대로라 "이게 앱의 그 캐릭터" 로 읽힌다.
 */
interface Shot {
  yaw: number
  position: [number, number, number]
  target: [number, number, number]
  /** 바닥 그림자를 구울지. 프로필 하나만 굽는다 — 나머지는 CSS drop-shadow 가 준다 */
  floorShadow: boolean
}

const ROOM: Shot = { yaw: PET_CAMERA.yaw, position: PET_CAMERA.position, target: PET_CAMERA.target, floorShadow: false }
/** 선반은 다섯이 나란히 서서 쉬기만 하므로 폴짝 여백이 필요 없다. 정면에 가깝게, 몸이 칸의 6할쯤 차도록 가까이 잡는다 */
const SHELF: Shot = { yaw: -0.05, position: [0, 1.55, 5.8], target: [0, 1.1, 0], floorShadow: false }
/** 프로필 칸은 120px 뿐이라 가까이서 몸 전체가 정사각을 채우게 한다 */
const PROFILE: Shot = { yaw: PET_CAMERA.yaw, position: [0, 1.15, 4.5], target: [0, 0.95, 0], floorShadow: true }

const STILL_SIZE = 480
const PROFILE_SIZE = 240
const CELL_SIZE = 360
const FPS = 30

/** 스프라이트 한 장의 무게 목표(바이트). 넘으면 품질을 한 단 내리고, 그래도 넘으면 멈춘다 */
const SPRITE_BUDGET = 250 * 1024
const STILL_QUALITY = 0.85
const SPRITE_QUALITIES = [0.8, 0.72]

/**
 * 정지 그림 목록. `at` 은 클립 길이에 대한 비율이다 — 처음에 설계 문서의 값으로 잡고, 찍힌 그림을 열어 보며
 * 고쳤다. 쉬는 자세(바인드 포즈)가 아니라 **반드시 클립을 틀고 그 시각으로 감아** 찍는다. 볼 붉힘 ·
 * 눈웃음 같은 표정 부품은 동작 안에서만 숨겨 두기 때문이다.
 */
interface Still {
  file: string
  character: string
  clip: string
  at: number
  shot: Shot
  size?: number
}

const IDLE_STILLS: Still[] = CHARACTERS.flatMap((spec) => [
  { file: `still-${spec.key}`, character: spec.key, clip: 'idle', at: 0, shot: ROOM },
  { file: `shelf-${spec.key}`, character: spec.key, clip: 'idle', at: 0, shot: SHELF },
])

const STILLS: Still[] = [
  ...IDLE_STILLS,
  // 두 팔을 V 로 든 순간
  { file: 'signal-poke', character: 'dog', clip: 'dance', at: 0.3, shot: ROOM },
  // 가장 높이 뜬 순간
  { file: 'signal-hop', character: 'cat', clip: 'hop', at: 0.55, shot: ROOM },
  // 팔꿈치를 꺾어 흔드는 순간
  { file: 'signal-wave', character: 'panda', clip: 'wave', at: 0.5, shot: ROOM },
  // 두 손을 볼에 댄 순간 — 볼 붉힘이 보여야 한다
  { file: 'signal-heart', character: 'duck', clip: 'shy', at: 0.5, shot: ROOM },
  // 주저앉아 팔을 휘젓는 순간
  { file: 'signal-sulk', character: 'bunny', clip: 'sulk', at: 0.5, shot: ROOM },
  // 감은 눈
  { file: 'sleep-dog', character: 'dog', clip: 'sleep', at: 0, shot: ROOM },
  // 눈웃음이 보이는 순간
  { file: 'profile-dog', character: 'dog', clip: 'wave', at: 0.5, shot: PROFILE, size: PROFILE_SIZE },
]

interface Sprite {
  file: string
  key: string
  character: string
  clip: string
  /** CSS 의 `steps()` 가 이 칸 수를 안다 — 다르면 오류로 멈춘다 */
  frames: number
  columns: number
}

const SPRITES: Sprite[] = [
  { file: 'sprite-cat-poke', key: 'cat-poke', character: 'cat', clip: 'poke', frames: 36, columns: 6 },
  { file: 'sprite-dog-dance', key: 'dog-dance', character: 'dog', clip: 'dance', frames: 25, columns: 5 },
]

interface Result {
  images: Record<string, string>
  sprites: Record<string, { clip: string; frames: number }>
}

const dataUrlBytes = (dataUrl: string) => Math.floor(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4)

async function shoot(): Promise<Result> {
  const mascots = new Map<string, Mascot>()
  await Promise.all(
    CHARACTERS.map(async (spec) => {
      mascots.set(spec.key, await loadMascot(spec.key))
    }),
  )

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
  renderer.setClearColor(0x000000, 0)
  renderer.setPixelRatio(1)
  // 그림자 맵은 늘 켜 두고 바닥판(그림자만 받는다)을 프로필 때만 세운다. 캐릭터 몸은 그림자를 받지 않으므로
  // 바닥판이 없으면 그림자 맵이 켜져 있어도 화면에 아무 흔적이 없다
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const scene = new THREE.Scene()
  addLighting(scene)
  const ground = createShadowCatcher()
  const camera = new THREE.PerspectiveCamera(PET_CAMERA.fov, 1, 0.1, 50)
  const stand = new THREE.Group()
  scene.add(stand)

  const mixers = new Map<string, THREE.AnimationMixer>()
  const clipOf = (character: string, name: string) => {
    const clip = mascots.get(character)!.clips.find((item) => item.name === name)
    if (!clip) throw new Error(`${character}.glb 에 ${name} 클립이 없습니다`)
    return clip
  }

  /** 클립을 틀고 그 시각으로 감아 둔다 */
  function pose(character: string, clipName: string, seconds: number) {
    const mascot = mascots.get(character)!
    let mixer = mixers.get(character)
    if (!mixer) {
      mixer = new THREE.AnimationMixer(mascot.model)
      mixers.set(character, mixer)
    }
    mixer.stopAllAction()
    mixer.clipAction(clipOf(character, clipName)).reset().play()
    mixer.setTime(seconds)
  }

  function setUp(character: string, shot: Shot, size: number) {
    const mascot = mascots.get(character)!
    renderer.setSize(size, size, false)
    camera.position.set(...shot.position)
    camera.lookAt(...shot.target)
    stand.rotation.y = shot.yaw
    stand.scale.setScalar(scaleMascot(mascot))
    stand.add(mascot.root)
    if (shot.floorShadow) scene.add(ground)
    else scene.remove(ground)
    return mascot
  }

  const images: Record<string, string> = {}

  for (const still of STILLS) {
    const mascot = setUp(still.character, still.shot, still.size ?? STILL_SIZE)
    pose(still.character, still.clip, clipOf(still.character, still.clip).duration * still.at)
    renderer.render(scene, camera)
    images[still.file] = renderer.domElement.toDataURL('image/webp', STILL_QUALITY)
    mascot.root.removeFromParent()
  }

  const sprites: Result['sprites'] = {}
  for (const sprite of SPRITES) {
    const clip = clipOf(sprite.character, sprite.clip)
    const frames = Math.round(clip.duration * FPS)
    if (frames !== sprite.frames) {
      throw new Error(
        `${sprite.character}.glb 의 ${sprite.clip} 가 ${frames}칸(${clip.duration}초)입니다. ` +
          `CSS 는 ${sprite.frames}칸을 기대합니다 — miniroom.css 의 스프라이트 시간도 함께 고치세요`,
      )
    }
    const rows = Math.ceil(frames / sprite.columns)
    const sheet = document.createElement('canvas')
    sheet.width = sprite.columns * CELL_SIZE
    sheet.height = rows * CELL_SIZE
    const context = sheet.getContext('2d')!

    const mascot = setUp(sprite.character, ROOM, CELL_SIZE)
    for (let index = 0; index < frames; index += 1) {
      pose(sprite.character, sprite.clip, index / FPS)
      renderer.render(scene, camera)
      // WebGL 캔버스는 다음 렌더 때 지워지므로 그린 직후에 2D 캔버스로 옮긴다
      context.drawImage(
        renderer.domElement,
        (index % sprite.columns) * CELL_SIZE,
        Math.floor(index / sprite.columns) * CELL_SIZE,
      )
    }
    mascot.root.removeFromParent()

    let chosen: string | null = null
    for (const quality of SPRITE_QUALITIES) {
      const dataUrl = sheet.toDataURL('image/webp', quality)
      chosen = dataUrl
      if (dataUrlBytes(dataUrl) <= SPRITE_BUDGET) break
    }
    if (!chosen || dataUrlBytes(chosen) > SPRITE_BUDGET) {
      throw new Error(`${sprite.file} 이 ${dataUrlBytes(chosen ?? '')}바이트라 목표(${SPRITE_BUDGET})를 넘습니다 — 칸을 320px 로 줄이세요`)
    }
    images[sprite.file] = chosen
    sprites[sprite.key] = { clip: sprite.clip, frames }
  }

  // 만든 것은 되돌린다
  for (const mixer of mixers.values()) mixer.stopAllAction()
  for (const [character, mixer] of mixers) mixer.uncacheRoot(mascots.get(character)!.model)
  for (const mascot of mascots.values()) disposeMascot(mascot)
  ground.geometry.dispose()
  ;(ground.material as THREE.Material).dispose()
  renderer.dispose()
  renderer.forceContextLoss()
  return { images, sprites }
}

const target = window as unknown as { landing?: Result; landingError?: string }
shoot().then(
  (result) => {
    target.landing = result
    document.body.setAttribute('data-ready', 'true')
  },
  (error: unknown) => {
    target.landingError = String(error)
    document.body.setAttribute('data-ready', 'true')
  },
)
